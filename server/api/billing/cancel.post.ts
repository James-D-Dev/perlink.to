import { z } from 'zod'
import type { H3Event } from 'h3'
import { getDB } from '../../utils/db'
import { creemApi, creemEnabled, switchCreemSubscription } from '../../utils/creem'
import { adminChatId } from '../../utils/paymentReview'
import { sendTelegram } from '../../utils/telegram'
import { escapeHtml } from '../../utils/email'
import { addSupportMessage, notifyAdminOfSupport, SUPPORT_MAX_LENGTH } from '../../utils/support'
import { CANCEL_REASONS, SAVE_OFFERS, type CancelOutcome } from '#shared/cancelReasons'
import type { BillingPeriod } from '#shared/plans'

const bodySchema = z.object({
  reasons: z.array(z.enum(CANCEL_REASONS)).max(CANCEL_REASONS.length).default([]),
  message: z.string().trim().max(2000).default(''),
  /**
   * cancel: cancel the running subscription; switch: move it to Starter
   * instead (the "too expensive" offer); keep: they changed their mind after
   * saying why; ask: only tell us why (cancelled in Creem's portal)
   */
  action: z.enum(['cancel', 'switch', 'keep', 'ask']).optional(),
  /** Older clients: true cancels, false only says why */
  cancel: z.boolean().optional(),
  /** Closed the "why did you cancel?" question without answering */
  skip: z.boolean().optional(),
  /** The offer the sheet showed before this */
  offer: z.enum(SAVE_OFFERS).nullable().optional(),
  /** What's missing, for the support inbox (the "missing feature" offer) */
  feature: z.string().trim().max(SUPPORT_MAX_LENGTH).default(''),
})

// Cancelling a card subscription from the dashboard, with why, after one
// offer that fits the reason (switch to Starter, keep the free plan, tell us
// what's missing, get help). The plan stays on until the period (or trial)
// ends and nothing more is charged. The reasons are kept as feedback (type
// 'cancel', subject starting with the subscription id, so it's asked once),
// in cancel_feedback with what was offered and how it ended, and sent to the
// superadmin's Telegram.
export default defineEventHandler(async (event) => {
  const user = event.context.user
  if (!user) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  const body = bodySchema.safeParse(await readBody(event))
  if (!body.success) throw createError({ statusCode: 400, statusMessage: 'Invalid request' })
  const { reasons, message, skip, offer, feature } = body.data
  const action = body.data.action ?? (body.data.cancel === false ? 'ask' : 'cancel')
  const db = getDB(event)

  // Cancel, switch and keep act on a running subscription; ask on the last one
  const running = action !== 'ask'
  const sub = await db.prepare(`SELECT id, plan, period, status, renews_at, ends_at FROM subscriptions
      WHERE user_id = ? AND id LIKE 'sub_%' ${running ? `AND status IN ('on_trial', 'active', 'past_due')` : ''}
      ORDER BY updated_at DESC LIMIT 1`)
    .bind(user.id)
    .first<{ id: string; plan: string; period: string; status: string; renews_at: string | null; ends_at: string | null }>()
  if (!sub) throw createError({ statusCode: 404, statusMessage: 'No subscription to cancel' })
  const wasTrial = sub.status === 'on_trial'
  let endsAt = sub.ends_at ?? sub.renews_at

  if (action === 'cancel') {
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

  if (action === 'switch') {
    if (sub.plan !== 'plus' && sub.plan !== 'max') throw createError({ statusCode: 409, statusMessage: 'Your plan is already Starter' })
    if (!creemEnabled(event)) throw createError({ statusCode: 503, statusMessage: 'Card payments are not available right now' })
    try {
      // Same period, cheaper plan, nothing charged today. The subscription
      // row is left to Creem's webhook: it switches the account's plan only
      // when the row still says the plan it's moving from.
      const switched = await switchCreemSubscription(event, sub.id, 'starter', sub.period as BillingPeriod, 'proration-charge')
      if (!switched) throw createError({ statusCode: 503, statusMessage: 'Starter is not on sale by card yet' })
    } catch (error: any) {
      if (error?.statusCode) throw error
      console.error('[creem] switch to starter failed:', error?.message)
      throw createError({ statusCode: 502, statusMessage: 'Could not switch your plan, please try again or email support@perlink.to' })
    }
  }

  // What's missing goes to the support inbox, so the team can answer in the chat
  if (feature) {
    const text = `[${sub.plan}${wasTrial ? ' trial' : ''} · cancel form] ${feature}`.slice(0, SUPPORT_MAX_LENGTH)
    try {
      const id = await addSupportMessage(event, user.id, 'user', text)
      const profile = await db.prepare('SELECT name, email FROM profiles WHERE id = ?').bind(user.id).first<{ name: string | null; email: string | null }>()
      await notifyAdminOfSupport(event, id, { id: user.id, name: profile?.name, email: profile?.email ?? user.email }, text).catch(() => {})
    } catch (error: any) {
      console.warn('[cancel] feature request not saved:', error?.message)
    }
  }

  const note = [message, feature].filter(Boolean).join('\n\n')
  const answered = reasons.length > 0 || !!note
  // The feedback row says this subscription was asked about; only for a cancel
  // (or the portal question), so someone who stays is asked again if they
  // later cancel in Creem's portal
  if (action === 'cancel' || action === 'ask') {
    await db.prepare(`INSERT INTO feedback (user_id, type, subject, message, status) VALUES (?, ?, ?, ?, 'pending')`)
      .bind(user.id, answered || !skip ? 'cancel' : 'cancel_skipped', `${sub.id} · ${sub.plan} ${sub.period}${wasTrial ? ' · trial' : ''} · ${reasons.join(', ') || '-'}`, note || '-')
      .run()
  }

  const outcome: CancelOutcome = action === 'cancel' ? 'cancelled' : action === 'switch' ? 'switched' : action === 'keep' ? 'kept' : skip ? 'skipped' : 'asked'
  // A "kept" with nothing said isn't worth a row
  if (outcome !== 'kept' || answered) {
    await saveCancelFeedback(event, {
      userId: user.id, subscriptionId: sub.id, plan: sub.plan, period: sub.period, wasTrial,
      reasons: reasons.join(','), message: note || null, offer: offer ?? null, outcome,
    })
  }

  // The superadmin hears about it, with why
  const chatId = await adminChatId(event).catch(() => null)
  if (chatId && (action === 'cancel' || action === 'switch' || answered)) {
    const heading = {
      cancelled: '😢 <b>Huỷ gói</b>',
      switched: '🙌 <b>Giữ được khách: chuyển xuống Starter</b>',
      kept: '🙌 <b>Định huỷ nhưng giữ gói</b>',
      asked: '😢 <b>Lý do huỷ gói</b>',
      skipped: '😢 <b>Lý do huỷ gói</b>',
    }[outcome]
    const lines = [
      `${heading} ${escapeHtml(sub.plan)} ${escapeHtml(sub.period)}${wasTrial ? ' (đang dùng thử)' : ''}`,
      escapeHtml(user.email ?? user.id),
      action === 'cancel' && endsAt ? `Dùng đến: ${escapeHtml(endsAt.slice(0, 10))}` : '',
      reasons.length ? `<b>Lý do:</b> ${escapeHtml(reasons.join(', '))}` : '<i>Không chọn lý do</i>',
      offer ? `<b>Đã đề nghị:</b> ${escapeHtml(offer)}` : '',
      message ? `<b>Góp ý:</b> ${escapeHtml(message)}` : '',
      feature ? `<b>Thiếu tính năng:</b> ${escapeHtml(feature)}` : '',
    ].filter(Boolean)
    await sendTelegram(event, chatId, lines.join('\n')).catch(() => null)
  }
  return { cancelled: action === 'cancel', switched: action === 'switch', endsAt }
})

/** One row in cancel_feedback; skipped quietly until migration 0044 is applied */
async function saveCancelFeedback(event: H3Event, row: {
  userId: string; subscriptionId: string; plan: string; period: string; wasTrial: boolean
  reasons: string; message: string | null; offer: string | null; outcome: CancelOutcome
}) {
  try {
    await getDB(event).prepare(`INSERT INTO cancel_feedback (user_id, subscription_id, plan, period, was_trial, reasons, message, offer, outcome)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(row.userId, row.subscriptionId, row.plan, row.period, row.wasTrial ? 1 : 0, row.reasons, row.message, row.offer, row.outcome)
      .run()
  } catch (error: any) {
    console.warn('[cancel] cancel_feedback not saved (migration 0044 applied?):', error?.message)
  }
}
