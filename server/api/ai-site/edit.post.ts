import { z } from 'zod'
import { getDB } from '../../utils/db'
import { requireNotRemoved } from '../../utils/moderation'
import { aiEnabled, turnsLeftToday, type ChatRow } from '../../utils/aiSite/builder'
import { runEditTurn, type EditResult } from '../../utils/aiSite/edit'

const bodySchema = z.object({
  /** Empty on the first message about this site in this visit */
  chatId: z.string().max(40).optional(),
  username: z.string().min(1).max(60),
  lang: z.string().max(5),
  text: z.string().max(2000).optional(),
  answers: z.record(z.string().max(40), z.string().max(1000)).optional(),
  /** The site as it is in the editor now, unsaved changes included */
  site: z.object({
    title: z.string().max(200),
    bio: z.string().max(1000),
    blocks: z.array(z.object({
      id: z.string().max(80),
      name: z.string().max(40),
      hidden: z.boolean().optional(),
      index: z.number().optional(),
      data: z.record(z.string(), z.unknown()).optional(),
    }).passthrough()).max(60),
  }),
})

// The editor's AI assistant: one message. Lines of JSON like /api/ai-site/chat:
// the chat's id, pings while Claude works, then the result (an edit to apply,
// questions, a message or an error)
export default defineEventHandler(async (event) => {
  const user = event.context.user
  if (!user) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  if (!aiEnabled(event)) throw createError({ statusCode: 503, statusMessage: 'The AI assistant is not available' })
  const raw = await readBody(event)
  if (JSON.stringify(raw ?? {}).length > 200_000) throw createError({ statusCode: 413, statusMessage: 'The site is too large for the assistant' })
  const body = bodySchema.safeParse(raw)
  if (!body.success) throw createError({ statusCode: 400, statusMessage: 'Invalid input' })
  const input = body.data
  if (!input.text?.trim() && !input.answers) throw createError({ statusCode: 400, statusMessage: 'Say what to change' })

  const db = getDB(event)
  const site = await db.prepare('SELECT id FROM bio_pages WHERE username = ? AND user_id = ?').bind(input.username.toLowerCase(), user.id).first<{ id: string }>()
  if (!site) throw createError({ statusCode: 404, statusMessage: 'Site not found' })
  await requireNotRemoved(event, site.id)

  let chat: ChatRow | null = null
  if (input.chatId) {
    chat = await db.prepare('SELECT id, user_id, messages, spec, turns, builds FROM ai_site_chats WHERE id = ? AND user_id = ? AND bio_page_id = ?')
      .bind(input.chatId, user.id, site.id).first<ChatRow>()
  }
  if (!chat) {
    const id = crypto.randomUUID()
    await db.prepare('INSERT INTO ai_site_chats (id, user_id, bio_page_id) VALUES (?, ?, ?)').bind(id, user.id, site.id).run()
    chat = { id, user_id: user.id, messages: '[]', spec: null, turns: 0, builds: 0 }
  }

  const { left, limit } = await turnsLeftToday(event, user.id)

  setResponseHeader(event, 'Content-Type', 'application/x-ndjson; charset=utf-8')
  setResponseHeader(event, 'Cache-Control', 'no-store')
  const encoder = new TextEncoder()
  const current = chat
  return new ReadableStream({
    async start(controller) {
      const send = (line: object) => controller.enqueue(encoder.encode(`${JSON.stringify(line)}\n`))
      send({ type: 'chat', chatId: current.id })
      let result: EditResult
      if (left <= 0) {
        result = { type: 'error', code: 'limit', text: String(limit) }
      } else {
        try {
          result = await runEditTurn(event, current, input.site as any, { text: input.text, answers: input.answers, lang: input.lang }, () => send({ type: 'ping' }))
        } catch (error) {
          console.error('[ai-edit] turn failed', error)
          result = { type: 'error', code: 'failed' }
        }
      }
      send(result)
      controller.close()
    },
  })
})
