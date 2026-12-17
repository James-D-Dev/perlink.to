import { z } from 'zod'
import { getDB } from '../../utils/db'
import { aiEnabled, briefMessage, buildsLeftToday, runTurn, type ChatRow, type TurnResult } from '../../utils/aiSite/builder'

const bodySchema = z.object({
  /** Empty to start: then `brief` is the first message */
  chatId: z.string().max(40).optional(),
  brief: z.object({
    goal: z.string().max(80).optional(),
    name: z.string().trim().min(1).max(60),
    about: z.string().trim().min(1).max(1000),
    details: z.string().max(3000).optional(),
    lang: z.string().max(5),
  }).optional(),
  /** A message, e.g. a change after the preview */
  text: z.string().max(2000).optional(),
  /** Answers to the questions asked last, by question id */
  answers: z.record(z.string().max(40), z.string().max(1000)).optional(),
})

// One turn of the AI site builder. Answers as lines of JSON: the chat's id
// first, a ping every few seconds while Claude works (a build can take a
// minute, longer than a proxy waits for a silent response), then the result.
export default defineEventHandler(async (event) => {
  const user = event.context.user
  if (!user) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  if (!aiEnabled(event)) throw createError({ statusCode: 503, statusMessage: 'The AI builder is not available' })
  const body = bodySchema.safeParse(await readBody(event))
  if (!body.success) throw createError({ statusCode: 400, statusMessage: 'Invalid input' })
  const input = body.data

  const db = getDB(event)
  let chat: ChatRow | null
  if (input.chatId) {
    chat = await db.prepare('SELECT id, user_id, messages, spec, turns, builds FROM ai_site_chats WHERE id = ? AND user_id = ?').bind(input.chatId, user.id).first<ChatRow>()
    if (!chat) throw createError({ statusCode: 404, statusMessage: 'Chat not found' })
  } else {
    if (!input.brief) throw createError({ statusCode: 400, statusMessage: 'Tell us about the site first' })
    const id = crypto.randomUUID()
    await db.prepare('INSERT INTO ai_site_chats (id, user_id) VALUES (?, ?)').bind(id, user.id).run()
    chat = { id, user_id: user.id, messages: '[]', spec: null, turns: 0, builds: 0 }
  }

  const { left, limit } = await buildsLeftToday(event, user.id)
  const text = input.brief && !input.chatId ? briefMessage(input.brief) : input.text

  setResponseHeader(event, 'Content-Type', 'application/x-ndjson; charset=utf-8')
  setResponseHeader(event, 'Cache-Control', 'no-store')
  const encoder = new TextEncoder()
  const current = chat
  return new ReadableStream({
    async start(controller) {
      const send = (line: object) => controller.enqueue(encoder.encode(`${JSON.stringify(line)}\n`))
      send({ type: 'chat', chatId: current.id })
      let result: TurnResult
      if (left <= 0) {
        result = { type: 'error', code: 'limit', text: String(limit) }
      } else {
        try {
          result = await runTurn(event, current, { text, answers: input.answers }, () => send({ type: 'ping' }))
        } catch (error) {
          console.error('[ai-site] turn failed', error)
          result = { type: 'error', code: 'failed' }
        }
      }
      send(result.type === 'site' ? { ...result, left: Math.max(0, left - 1) } : result)
      controller.close()
    },
  })
})
