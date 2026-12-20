import type { H3Event } from 'h3'
import Anthropic from '@anthropic-ai/sdk'
import { z } from 'zod'
import { getDB } from '../db'
import { getAccountPlan } from '../plan'
import { findMatches, getScanRules } from '../contentScan'
import { BLOCK_SCHEMAS, toBlocks, type AiBlockName } from './blocks'
import { ASK_TOOL, BUILD_TOOL, SYSTEM_PROMPT, TEMPLATE_IDS } from './prompt'

// The AI site builder: a conversation with Claude that asks for the facts a
// site needs (ask_user) and builds it (build_site). Each request from the
// page is one turn: what they wrote, then Claude until it asks, builds or
// answers. The conversation is kept in ai_site_chats.

export const MODEL = 'claude-opus-5-5'
/** A build the checks reject is sent back to fix, this many times */
const FIX_ATTEMPTS = 2
export const TURNS_PER_CHAT = 25

/** Sites built (previews) a day, by plan; paid plans include more */
export const BUILDS_PER_DAY: Record<string, number> = { free: 3, starter: 15, plus: 25, max: 40 }
/** Messages a day (questions, answers, off-topic replies included): this many per build allowed */
const TURNS_PER_BUILD = 8
/** A plain-text reply is a sentence or two; anything longer is cut */
export const MESSAGE_MAX = 600

type Msg = Anthropic.Beta.BetaMessageParam
type Block = Anthropic.Beta.BetaContentBlock

export interface SiteSpec {
  templateId: string
  language: string
  title: string
  bio: string
  blocks: ReturnType<typeof toBlocks>
  addressIdeas: string[]
  summary: string
}

export interface AskPayload { message: string; questions: { id: string; question: string; options?: string[]; multiple?: boolean; placeholder?: string }[] }

/** What a turn ends with, for the page */
export type TurnResult =
  | { type: 'ask'; ask: AskPayload }
  | { type: 'site'; site: SiteSpec }
  | { type: 'message'; text: string }
  | { type: 'error'; code: 'refused' | 'blocked' | 'failed' | 'limit'; text?: string }

export interface ChatRow { id: string; user_id: string; messages: string; spec: string | null; turns: number; builds: number }

export const aiEnabled = (event: H3Event) => !!useRuntimeConfig(event).anthropicApiKey

export async function buildsLeftToday(event: H3Event, userId: string) {
  const { plan } = await getAccountPlan(event, userId).catch(() => ({ plan: 'free' as const }))
  const row = await getDB(event).prepare(`SELECT COALESCE(SUM(builds), 0) AS n, COALESCE(SUM(turns), 0) AS t FROM ai_site_chats WHERE user_id = ? AND updated_at >= datetime('now', '-1 day')`)
    .bind(userId).first<{ n: number; t: number }>()
  const limit = BUILDS_PER_DAY[plan] ?? BUILDS_PER_DAY.free!
  // Out of builds, or of messages (so the chat can't be used for anything but sites)
  const turnsLeft = limit * TURNS_PER_BUILD - (row?.t ?? 0)
  return { plan, limit, left: turnsLeft > 0 ? Math.max(0, limit - (row?.n ?? 0)) : 0 }
}

/** Messages left today, for the editor's assistant (which builds no new sites) */
export async function turnsLeftToday(event: H3Event, userId: string) {
  const { plan } = await getAccountPlan(event, userId).catch(() => ({ plan: 'free' as const }))
  const row = await getDB(event).prepare(`SELECT COALESCE(SUM(turns), 0) AS t FROM ai_site_chats WHERE user_id = ? AND updated_at >= datetime('now', '-1 day')`)
    .bind(userId).first<{ t: number }>()
  const limit = (BUILDS_PER_DAY[plan] ?? BUILDS_PER_DAY.free!) * TURNS_PER_BUILD
  return { plan, limit, left: Math.max(0, limit - (row?.t ?? 0)) }
}

const buildInput = z.object({
  templateId: z.string(),
  language: z.enum(['en', 'vi', 'zh', 'ja', 'ko']),
  title: z.string().trim().min(1).max(60),
  bio: z.string().trim().max(160),
  blocks: z.array(z.object({ name: z.string(), data: z.record(z.string(), z.unknown()) })).min(1).max(12),
  addressIdeas: z.array(z.string()).max(3).default([]),
  summary: z.string().trim().max(800).default(''),
})

/** The model's build, checked: the site, or what to fix */
function checkBuild(input: unknown): { site: SiteSpec } | { errors: string[] } {
  const parsed = buildInput.safeParse(input)
  if (!parsed.success) return { errors: parsed.error.issues.map(i => `${i.path.join('.')}: ${i.message}`) }
  const errors: string[] = []
  if (!TEMPLATE_IDS.includes(parsed.data.templateId)) errors.push(`templateId: unknown template "${parsed.data.templateId}"`)
  const blocks: { name: AiBlockName; data: Record<string, any> }[] = []
  parsed.data.blocks.forEach((block, i) => {
    const schema = BLOCK_SCHEMAS[block.name as AiBlockName]
    if (!schema) {
      errors.push(`blocks.${i}.name: "${block.name}" is not a block you can use`)
      return
    }
    const data = schema.safeParse(block.data)
    if (!data.success) errors.push(...data.error.issues.map(issue => `blocks.${i} (${block.name}).data.${issue.path.join('.')}: ${issue.message}`))
    else blocks.push({ name: block.name as AiBlockName, data: data.data as Record<string, any> })
  })
  if (errors.length) return { errors }
  const addressIdeas = parsed.data.addressIdeas
    .map(a => a.toLowerCase().replace(/[^a-z0-9-]/g, '').replace(/^-+|-+$/g, '').slice(0, 30))
    .filter(a => a.length >= 3)
  return { site: { ...parsed.data, addressIdeas, blocks: toBlocks(blocks) } }
}

/** The person's words for this turn, answering the tool calls the last assistant message left open */
function userTurn(messages: Msg[], input: { text?: string; answers?: Record<string, string> }): Msg {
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
      content.push({ type: 'tool_result', tool_use_id: call.id, content: 'The person is looking at the preview.' })
    }
  }
  const text = input.text?.trim()
  if (text) content.push({ type: 'text', text })
  if (!content.length) content.push({ type: 'text', text: 'Continue.' })
  return { role: 'user', content }
}

/**
 * One turn of a chat: adds what the person wrote, asks Claude, and saves the
 * conversation. `progress` is called while waiting, to keep the connection busy.
 */
export async function runTurn(event: H3Event, chat: ChatRow, input: { text?: string; answers?: Record<string, string> }, progress: () => void): Promise<TurnResult> {
  if (chat.turns >= TURNS_PER_CHAT) return { type: 'error', code: 'limit', text: 'turns' }
  const messages: Msg[] = JSON.parse(chat.messages)
  messages.push(userTurn(messages, input))

  const client = new Anthropic({ apiKey: String(useRuntimeConfig(event).anthropicApiKey) })
  let usage = { input: 0, output: 0 }
  let result: TurnResult | null = null
  let built: SiteSpec | null = null

  for (let attempt = 0; attempt <= FIX_ATTEMPTS && !result; attempt++) {
    const timer = setInterval(progress, 4000)
    let response: Anthropic.Beta.BetaMessage
    try {
      response = await client.beta.messages.stream({
        model: MODEL,
        max_tokens: 24000,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        thinking: { type: 'adaptive' },
        output_config: { effort: 'medium' },
        system: [{ type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
        tools: [ASK_TOOL, BUILD_TOOL] as Anthropic.Beta.BetaToolUnion[],
        messages,
      }).finalMessage()
    } catch (error) {
      console.error('[ai-site] request failed', error instanceof Anthropic.APIError ? `${error.status} ${error.message}` : error)
      return { type: 'error', code: 'failed' }
    } finally {
      clearInterval(timer)
    }
    usage = {
      input: usage.input + response.usage.input_tokens + (response.usage.cache_read_input_tokens ?? 0) + (response.usage.cache_creation_input_tokens ?? 0),
      output: usage.output + response.usage.output_tokens,
    }

    if (response.stop_reason === 'refusal') {
      // The refused turn isn't kept: the chat goes on from before it
      await save(event, chat.id, null, null, usage, 0)
      return { type: 'error', code: 'refused' }
    }
    if (response.stop_reason === 'max_tokens') {
      await save(event, chat.id, null, null, usage, 0)
      return { type: 'error', code: 'failed' }
    }
    messages.push({ role: 'assistant', content: response.content })

    const calls = response.content.filter((b): b is Anthropic.Beta.BetaToolUseBlock => b.type === 'tool_use')
    const build = calls.find(c => c.name === 'build_site')
    const ask = calls.find(c => c.name === 'ask_user')
    if (build) {
      const checked = checkBuild(build.input)
      if ('errors' in checked) {
        // Back to the model to fix; every call it made gets an answer
        messages.push({ role: 'user', content: calls.map(c => c === build
          ? { type: 'tool_result' as const, tool_use_id: c.id, is_error: true, content: `The site didn't pass the checks. Fix these and call build_site again with the whole site:\n${checked.errors.slice(0, 30).join('\n')}` }
          : { type: 'tool_result' as const, tool_use_id: c.id, content: 'Not shown: fix the site first.' }) })
        if (attempt === FIX_ATTEMPTS) result = { type: 'error', code: 'failed' }
        continue
      }
      // Our own Terms check, the same one the weekly scan runs
      const matches = findMatches(JSON.stringify(checked.site), await getScanRules(event))
      if (matches.length) {
        console.warn('[ai-site] blocked build', chat.id, matches.join(', '))
        await save(event, chat.id, null, null, usage, 0)
        return { type: 'error', code: 'blocked' }
      }
      built = checked.site
      result = { type: 'site', site: checked.site }
    } else if (ask) {
      const parsed = (ask.input ?? {}) as AskPayload
      result = { type: 'ask', ask: { message: String(parsed.message ?? ''), questions: (parsed.questions ?? []).slice(0, 4) } }
    } else {
      const text = response.content.filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text').map(b => b.text).join('\n').trim()
      result = { type: 'message', text: text.length > MESSAGE_MAX ? `${text.slice(0, MESSAGE_MAX).trimEnd()}…` : text }
    }
  }

  await save(event, chat.id, messages, built, usage, built ? 1 : 0)
  return result ?? { type: 'error', code: 'failed' }
}

export async function save(event: H3Event, id: string, messages: Msg[] | null, spec: SiteSpec | null, usage: { input: number; output: number }, builds: number) {
  await getDB(event).prepare(`UPDATE ai_site_chats SET
      messages = COALESCE(?, messages), spec = COALESCE(?, spec), turns = turns + 1, builds = builds + ?,
      input_tokens = input_tokens + ?, output_tokens = output_tokens + ?, updated_at = datetime('now')
    WHERE id = ?`)
    .bind(messages ? JSON.stringify(messages) : null, spec ? JSON.stringify(spec) : null, builds, usage.input, usage.output, id)
    .run()
}

/** The first message: what they filled in on the page */
export function briefMessage(brief: { goal?: string; name: string; about: string; details?: string; lang: string }) {
  return [
    `Interface language: ${brief.lang}`,
    brief.goal ? `What the site is for: ${brief.goal}` : '',
    `Name: ${brief.name}`,
    `About it: ${brief.about}`,
    brief.details?.trim() ? `Details they added (links, prices, hours, contacts...):\n${brief.details.trim()}` : '',
  ].filter(Boolean).join('\n\n')
}
