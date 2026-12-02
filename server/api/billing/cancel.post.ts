import { z } from 'zod'
import { getDB } from '../../utils/db'
import { creemApi, creemEnabled } from '../../utils/creem'
import { adminChatId } from '../../utils/paymentReview'
import { sendTelegram } from '../../utils/telegram'
import { escapeHtml } from '../../utils/email'
import { CANCEL_REASONS } from '#shared/cancelReasons'

const bodySchema = z.object({
  reasons: z.array(z.enum(CANCEL_REASONS)).max(CANCEL_REASONS.length).default([]),
  message: z.string().trim().max(2000).default(''),
  /** true: cancel the running subscription; false: only tell us why (cancelled in Creem's portal) */
  cancel: z.boolean().default(true),
  /** Closed the "why did you cancel?" question without answering */
  skip: z.boolean().optional(),
})

// Cancelling a card subscription from the dashboard, with why. The plan stays
// on until the period (or trial) ends and nothing more is charged. The reasons
// are kept as feedback (type 'cancel', subject starting with the subscription
// id, so it's asked once) and sent to the superadmin's Telegram.
export default defineEventHandler(async (event) => {
  const user = event.context.user
  if (!user) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  const body = bodySchema.safeParse(await readBody(event))
  if (!body.success) throw createError({ statusCode: 400, statusMessage: 'Invalid request' })
  const { reasons, message, cancel, skip } = body.data
  const db = getDB(event)

  const sub = await db.prepare(`SELECT id, plan, period, status, renews_at, ends_at FROM subscriptions
      WHERE user_id = ? AND id LIKE 'sub_%' ${cancel ? `AND status IN ('on_trial', 'active', 'past_due')` : ''}
      ORDER BY updated_at DESC LIMIT 1`)
    .bind(user.id)
    .first<{ id: string; plan: string; period: string; status: string; renews_at: string | null; ends_at: string | null }>()
  if (!sub) throw createError({ statusCode: 404, statusMessage: 'No subscription to cancel' })
  const wasTrial = sub.status === 'on_trial'
  let endsAt = sub.ends_at ?? sub.renews_at

  if (cancel) {
    if (!creemEnabled(event)) throw createError({ statusCode: 503, statusMessage: 'Card payments are not available right now' })
    try {
      // At the end of the period: what's paid for (or the trial) stays on
      const res = await creemApi<{ current_period_end_date?: string | null }>(event, `/v1/subscriptions/${encodeURIComponent(sub.id)}/cancel`, {
        method: 'POST',
        body: { mode: 'scheduled', onExecute: 'cancel' },
      })
      endsAt = res?.current_period_end_date ?? endsAt
    } catch (error: any) {
      console.error('[creem] cancel failed:', error?.message)
      throw createError({ statusCode: 502, statusMessage: 'Could not cancel, please try again or email support@perlink.to' })
    }
    // Shown at once; Creem's webhook follows with the same and sets the plan's end
    await db.prepare(`UPDATE subscriptions SET status = 'cancelled', renews_at = NULL, ends_at = ?, updated_at = datetime('now') WHERE id = ?`)
      .bind(endsAt, sub.id).run()
  }

  const answered = reasons.length > 0 || !!message
  await db.prepare(`INSERT INTO feedback (user_id, type, subject, message, status) VALUES (?, ?, ?, ?, 'pending')`)
    .bind(user.id, answered || !skip ? 'cancel' : 'cancel_skipped', `${sub.id} · ${sub.plan} ${sub.period}${wasTrial ? ' · trial' : ''} · ${reasons.join(', ') || '-'}`, message || '-')
    .run()

  // The superadmin hears about it, with why
  const chatId = await adminChatId(event).catch(() => null)
  if (chatId && (cancel || answered)) {
    const lines = [
      `😢 <b>${cancel ? 'Huỷ gói' : 'Lý do huỷ gói'}</b> ${escapeHtml(sub.plan)} ${escapeHtml(sub.period)}${wasTrial ? ' (đang dùng thử)' : ''}`,
      escapeHtml(user.email ?? user.id),
      endsAt ? `Dùng đến: ${escapeHtml(endsAt.slice(0, 10))}` : '',
      reasons.length ? `<b>Lý do:</b> ${escapeHtml(reasons.join(', '))}` : '<i>Không chọn lý do</i>',
      message ? `<b>Góp ý:</b> ${escapeHtml(message)}` : '',
    ].filter(Boolean)
    await sendTelegram(event, chatId, lines.join('\n')).catch(() => null)
  }
  return { cancelled: cancel, endsAt }
})
