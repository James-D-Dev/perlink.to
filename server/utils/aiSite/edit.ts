import type { H3Event } from 'h3'
import Anthropic from '@anthropic-ai/sdk'
import { z } from 'zod'
import { nanoid } from 'nanoid'
import { findMatches, getScanRules } from '../contentScan'
import { AI_BLOCK_NAMES, BLOCK_SCHEMAS, withIds, type AiBlockName } from './blocks'
import { ASK_TOOL, BLOCK_LIST, FACT_RULES, SCOPE_RULES, TERMS_RULES } from './prompt'
import { MESSAGE_MAX, MODEL, TURNS_PER_CHAT, save, type AskPayload, type ChatRow } from './builder'

// The editor's AI assistant: the person asks for a change to the site they're
// editing, Claude makes it with edit_site (operations on the blocks), and the
// editor applies the result at once (with undo). Blocks Claude can't write
// (photos, press, blog, bank QR...) it can only move, hide or remove, and
// fields its schemas don't know (pictures on products, colours...) are kept.

export const EDIT_PROMPT = `You are the AI assistant inside Perlink's site editor. Perlink makes one-page websites at perlink.to/<address>. The person is editing their site and asks you to change it; you change it with the edit_site tool, and the change shows in their editor at once (they can undo it).

${SCOPE_RULES}

# How you work
- Each of their messages ends with the site as it is now, in <site>...</site> (JSON): title, bio, and its blocks in order, each with its id. Blocks with "editable": false (photos, press logos, blog, bank QR and other kinds) you can move, hide, show or remove, but not change: their content is edited in the editor.
- Make the change they ask for, and only that. Everything else stays as it is. Several changes go in one edit_site call.
- update: send the block's whole data as it should be after the change. Keep the id of every item you keep (in links, social, menu sections and items, products, testimonials, timeline); items without an id are new.
- add: name and data of a new block; after: the id of the block it goes after (null puts it first; leave it out to put it last).
- If the change needs facts you don't have (prices, hours, a link, a date), ask with ask_user, at most 3 short questions; or make the change with what you have and say in the summary what to fill in.
- You can't change the look (template, colours, fonts), photos, the 3D room, the address or settings, and you can't publish. For those, say in one or two sentences where it's done in the editor, naming the tab as they see it (the names in their language come with each message): Content (blocks), Header (name, photo, bio), Design (look, colours, fonts), 3D room, Blog, Settings (address, publishing). No markdown. Short questions about using the editor are fine too.
- Page text is written in the site's language unless they ask for another; talk to them in their language.
- summary: one or two sentences to them on what you changed.

${FACT_RULES}

# Blocks and their data
${BLOCK_LIST}

${TERMS_RULES}`

export const EDIT_TOOL = {
  name: 'edit_site',
  description: 'Change the site in the editor: its title, its bio line and its blocks. The change shows at once.',
  eager_input_streaming: true,
  input_schema: {
    type: 'object' as const,
    properties: {
      title: { type: 'string', maxLength: 60, description: 'New name on the page, only if it changes' },
      bio: { type: 'string', maxLength: 160, description: 'New line under the name, only if it changes' },
      operations: {
        type: 'array',
        maxItems: 20,
        items: {
          type: 'object',
          properties: {
            type: { type: 'string', enum: ['update', 'add', 'remove', 'move', 'hide', 'show'] },
            id: { type: 'string', description: 'The block (all but add)' },
            name: { type: 'string', enum: AI_BLOCK_NAMES, description: 'add: the kind of block' },
            data: { type: 'object', description: 'update and add: the whole data of the block' },
            after: { type: ['string', 'null'], description: 'add and move: the id of the block it goes after; null = first' },
          },
          required: ['type'],
          additionalProperties: false,
        },
      },
      summary: { type: 'string' },
    },
    required: ['operations', 'summary'],
    additionalProperties: false,
  },
}

type Msg = Anthropic.Beta.BetaMessageParam
type Block = Anthropic.Beta.BetaContentBlock
export interface EditSite { title: string; bio: string; blocks: { id: string; name: string; hidden?: boolean; index?: number; data?: Record<string, any> }[] }
export type EditResult =
  | { type: 'edit'; site: EditSite; summary: string }
  | { type: 'ask'; ask: AskPayload }
  | { type: 'message'; text: string }
  | { type: 'error'; code: 'refused' | 'blocked' | 'failed' | 'limit'; text?: string }

const FIX_ATTEMPTS = 2

// --- Reading the zod schemas: which fields Claude knows, at every level ---

const defOf = (s: any) => s?.def ?? s?._def
/** The schema under optional / default / preprocess */
function core(schema: any): any {
  let s = schema
  for (let i = 0; i < 10 && s; i++) {
    const d = defOf(s)
    if (!d) return s
    if (['optional', 'default', 'nullable', 'prefault', 'readonly', 'catch'].includes(d.type)) s = d.innerType
    else if (d.type === 'pipe') s = d.out
    else return s
  }
  return s
}
const isObj = (v: unknown): v is Record<string, any> => !!v && typeof v === 'object' && !Array.isArray(v)
const kindOf = (s: any) => defOf(core(s))?.type as string | undefined
const shapeOf = (s: any) => core(s)?.shape ?? defOf(core(s))?.shape ?? {}
const elementOf = (s: any) => defOf(core(s))?.element

/** What Claude sees of a block's data: the fields it knows, with the ids of items */
function view(schema: any, value: any): any {
  const kind = kindOf(schema)
  if (kind === 'object' && isObj(value)) {
    const out: Record<string, any> = {}
    if (typeof value.id === 'string') out.id = value.id
    for (const [key, field] of Object.entries(shapeOf(schema))) if (value[key] !== undefined && value[key] !== null) out[key] = view(field, value[key])
    return out
  }
  if (kind === 'array' && Array.isArray(value)) return value.map(item => view(elementOf(schema), item))
  return value
}

/** Puts the ids Claude kept (dropped by parsing) back on the parsed items */
function keepIds(schema: any, raw: any, parsed: any): any {
  const kind = kindOf(schema)
  if (kind === 'object' && isObj(raw) && isObj(parsed)) {
    for (const [key, field] of Object.entries(shapeOf(schema))) if (parsed[key] !== undefined) parsed[key] = keepIds(field, raw[key], parsed[key])
    if (typeof raw.id === 'string' && raw.id) parsed.id = raw.id
    return parsed
  }
  if (kind === 'array' && Array.isArray(raw) && Array.isArray(parsed)) return parsed.map((item, i) => keepIds(elementOf(schema), raw[i], item))
  return parsed
}

/**
 * The new data over the old: fields Claude knows come from the new data (left
 * out = removed), the rest (pictures, colours...) stay; items match by id
 */
function merge(schema: any, old: any, next: any): any {
  const kind = kindOf(schema)
  if (kind === 'object' && isObj(next)) {
    const out: Record<string, any> = isObj(old) ? { ...old } : {}
    for (const [key, field] of Object.entries(shapeOf(schema))) {
      if (next[key] === undefined) delete out[key]
      else out[key] = merge(field, out[key], next[key])
    }
    if (typeof next.id === 'string') out.id = next.id
    return out
  }
  if (kind === 'array' && Array.isArray(next)) {
    const olds = Array.isArray(old) ? old : []
    return next.map((item) => {
      const match = isObj(item) && typeof item.id === 'string' ? olds.find(o => isObj(o) && o.id === item.id) : undefined
      if (isObj(item) && !match) {
        const { id: _drop, ...fresh } = item
        return merge(elementOf(schema), undefined, fresh)
      }
      return merge(elementOf(schema), match, item)
    })
  }
  return next
}

const isAiBlock = (name: string): name is AiBlockName => name in BLOCK_SCHEMAS

/** The site as Claude reads it */
export function siteForModel(site: EditSite) {
  return {
    title: site.title,
    bio: site.bio,
    blocks: site.blocks.map(block => isAiBlock(block.name)
      ? { id: block.id, name: block.name, hidden: !!block.hidden, data: view(BLOCK_SCHEMAS[block.name], block.data ?? {}) }
      : { id: block.id, name: block.name, hidden: !!block.hidden, editable: false }),
  }
}

const editInput = z.object({
  title: z.string().trim().min(1).max(60).optional(),
  bio: z.string().trim().max(160).optional(),
  operations: z.array(z.object({
    type: z.enum(['update', 'add', 'remove', 'move', 'hide', 'show']),
    id: z.string().optional(),
    name: z.string().optional(),
    data: z.record(z.string(), z.unknown()).optional(),
    after: z.string().nullable().optional(),
  })).max(20),
  summary: z.string().trim().max(800).default(''),
})

/** Claude's edit applied to the site, or what to fix */
export function applyEdit(site: EditSite, input: unknown): { site: EditSite; summary: string } | { errors: string[] } {
  const parsed = editInput.safeParse(input)
  if (!parsed.success) return { errors: parsed.error.issues.map(i => `${i.path.join('.')}: ${i.message}`) }
  const blocks = structuredClone(site.blocks)
  const errors: string[] = []
  const at = (id: string | undefined) => blocks.findIndex(b => b.id === id)
  const place = (block: EditSite['blocks'][number], after: string | null | undefined, i: number) => {
    if (after === undefined) return blocks.push(block)
    if (after === null) return blocks.unshift(block)
    const index = at(after)
    if (index < 0) {
      errors.push(`operations.${i}.after: no block "${after}"`)
      return blocks.push(block)
    }
    blocks.splice(index + 1, 0, block)
  }
  const checkData = (name: AiBlockName, raw: Record<string, unknown>, i: number) => {
    const schema = BLOCK_SCHEMAS[name]
    const data = schema.safeParse(raw)
    if (data.success) return keepIds(schema, raw, data.data)
    errors.push(...data.error.issues.map(issue => `operations.${i} (${name}).data.${issue.path.join('.')}: ${issue.message}`))
    return null
  }

  parsed.data.operations.forEach((op, i) => {
    if (op.type === 'add') {
      if (!op.name || !isAiBlock(op.name)) return errors.push(`operations.${i}.name: "${op.name}" is not a block you can add`)
      const data = checkData(op.name, op.data ?? {}, i)
      if (data) place({ id: `${op.name}-${nanoid(8)}`, name: op.name, hidden: false, data: withIds(op.name, merge(BLOCK_SCHEMAS[op.name], undefined, data)) }, op.after, i)
      return
    }
    const index = at(op.id)
    if (index < 0) return errors.push(`operations.${i}.id: no block "${op.id}"`)
    const block = blocks[index]!
    if (op.type === 'remove') blocks.splice(index, 1)
    else if (op.type === 'hide' || op.type === 'show') block.hidden = op.type === 'hide'
    else if (op.type === 'move') {
      blocks.splice(index, 1)
      place(block, op.after ?? null, i)
    } else {
      if (!isAiBlock(block.name)) return errors.push(`operations.${i}: "${block.name}" blocks are edited in the editor; you can only move, hide or remove them`)
      const data = checkData(block.name, op.data ?? {}, i)
      if (data) block.data = withIds(block.name, merge(BLOCK_SCHEMAS[block.name], block.data, data))
    }
  })
  if (errors.length) return { errors }
  blocks.forEach((block, index) => { block.index = index })
  return {
    site: { title: parsed.data.title ?? site.title, bio: parsed.data.bio ?? site.bio, blocks },
    summary: parsed.data.summary,
  }
}

/** The editor's tabs as they read them, for pointing to one */
const TAB_NAMES: Record<string, string> = {
  en: 'Content, Header, Design, 3D room, Blog, Settings',
  vi: 'Nội dung, Đầu trang, Giao diện, Phòng 3D, Blog, Cài đặt',
  zh: '内容, 页眉, 设计, 3D 房间, 博客, 设置',
  ja: 'コンテンツ, ヘッダー, デザイン, 3Dルーム, ブログ, 設定',
  ko: '콘텐츠, 헤더, 디자인, 3D 룸, 블로그, 설정',
}

/** Their words with the site as it is now, answering the calls left open */
function userTurn(messages: Msg[], site: EditSite, input: { text?: string; answers?: Record<string, string>; lang: string }): Msg {
  const last = messages.at(-1)
  const content: Anthropic.Beta.BetaContentBlockParam[] = []
  const open = last?.role === 'assistant' && Array.isArray(last.content)
    ? (last.content as Block[]).filter((b): b is Anthropic.Beta.BetaToolUseBlock => b.type === 'tool_use')
    : []
  for (const call of open) {
    if (call.name === 'ask_user') {
      const questions = ((call.input as AskPayload)?.questions ?? [])
      const answers = questions.map(q => `${q.question}\n→ ${input.answers?.[q.id]?.trim() || '(skipped)'}`).join('\n\n')
      content.push({ type: 'tool_result', tool_use_id: call.id, content: answers || '(no answers)' })
    } else {
      content.push({ type: 'tool_result', tool_use_id: call.id, content: 'Applied in the editor.' })
    }
  }
  const text = input.text?.trim()
  content.push({
    type: 'text',
    text: `<site>\n${JSON.stringify(siteForModel(site))}\n</site>\n\nInterface language: ${input.lang} (editor tabs, in order: ${TAB_NAMES[input.lang] ?? TAB_NAMES.en})\n\n${text || (input.answers ? 'Here are my answers.' : 'Continue.')}`,
  })
  return { role: 'user', content }
}

/** One message to the editor's assistant */
export async function runEditTurn(event: H3Event, chat: ChatRow, site: EditSite, input: { text?: string; answers?: Record<string, string>; lang: string }, progress: () => void): Promise<EditResult> {
  if (chat.turns >= TURNS_PER_CHAT) return { type: 'error', code: 'limit', text: 'turns' }
  const messages: Msg[] = JSON.parse(chat.messages)
  messages.push(userTurn(messages, site, input))

  const client = new Anthropic({ apiKey: String(useRuntimeConfig(event).anthropicApiKey) })
  let usage = { input: 0, output: 0 }
  let result: EditResult | null = null

  for (let attempt = 0; attempt <= FIX_ATTEMPTS && !result; attempt++) {
    const timer = setInterval(progress, 4000)
    // The conversation so far is cached from one message to the next: the
    // mark goes on the last block of this request only (never saved)
    const sent = structuredClone(messages)
    const tail = sent.at(-1)!
    if (Array.isArray(tail.content) && tail.content.length) (tail.content.at(-1) as any).cache_control = { type: 'ephemeral' }
    let response: Anthropic.Beta.BetaMessage
    try {
      response = await client.beta.messages.stream({
        model: MODEL,
        max_tokens: 24000,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        thinking: { type: 'adaptive' },
        output_config: { effort: 'medium' },
        system: [{ type: 'text', text: EDIT_PROMPT, cache_control: { type: 'ephemeral' } }],
        tools: [EDIT_TOOL, ASK_TOOL] as Anthropic.Beta.BetaToolUnion[],
        messages: sent,
      }).finalMessage()
    } catch (error) {
      console.error('[ai-edit] request failed', error instanceof Anthropic.APIError ? `${error.status} ${error.message}` : error)
      return { type: 'error', code: 'failed' }
    } finally {
      clearInterval(timer)
    }
    usage = {
      input: usage.input + response.usage.input_tokens + (response.usage.cache_read_input_tokens ?? 0) + (response.usage.cache_creation_input_tokens ?? 0),
      output: usage.output + response.usage.output_tokens,
    }
    if (response.stop_reason === 'refusal') {
      await save(event, chat.id, null, null, usage, 0)
      return { type: 'error', code: 'refused' }
    }
    if (response.stop_reason === 'max_tokens') {
      await save(event, chat.id, null, null, usage, 0)
      return { type: 'error', code: 'failed' }
    }
    messages.push({ role: 'assistant', content: response.content })

    const calls = response.content.filter((b): b is Anthropic.Beta.BetaToolUseBlock => b.type === 'tool_use')
    const edit = calls.find(c => c.name === 'edit_site')
    const ask = calls.find(c => c.name === 'ask_user')
    if (edit) {
      const applied = applyEdit(site, edit.input)
      if ('errors' in applied) {
        messages.push({ role: 'user', content: calls.map(c => c === edit
          ? { type: 'tool_result' as const, tool_use_id: c.id, is_error: true, content: `Nothing was applied. Fix these and call edit_site again with all the changes:\n${applied.errors.slice(0, 30).join('\n')}` }
          : { type: 'tool_result' as const, tool_use_id: c.id, content: 'Not shown: fix the edit first.' }) })
        if (attempt === FIX_ATTEMPTS) result = { type: 'error', code: 'failed' }
        continue
      }
      const matches = findMatches(JSON.stringify(applied.site), await getScanRules(event))
      if (matches.length) {
        console.warn('[ai-edit] blocked edit', chat.id, matches.join(', '))
        await save(event, chat.id, null, null, usage, 0)
        return { type: 'error', code: 'blocked' }
      }
      result = { type: 'edit', site: applied.site, summary: applied.summary }
    } else if (ask) {
      const parsed = (ask.input ?? {}) as AskPayload
      result = { type: 'ask', ask: { message: String(parsed.message ?? ''), questions: (parsed.questions ?? []).slice(0, 3) } }
    } else {
      const text = response.content.filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text').map(b => b.text).join('\n').trim()
      result = { type: 'message', text: text.length > MESSAGE_MAX ? `${text.slice(0, MESSAGE_MAX).trimEnd()}…` : text }
    }
  }

  await save(event, chat.id, messages, null, usage, 0)
  return result ?? { type: 'error', code: 'failed' }
}
