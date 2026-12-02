import { getDB } from '../../../utils/db'
import { requireSuperadmin } from '../../../utils/superadmin'
import { PAYMENT_SELECT, parseCheck, type PaymentRow } from '../../../utils/paymentReview'
import { describeCheck } from '../../../utils/cryptoPayments'
import { CRYPTO_NETWORK_BY_ID } from '#shared/crypto'
import { paymentProducts } from '../../../utils/weddingPass'
import { TRIAL_DAYS, TRIAL_PLAN } from '#shared/plans'

/** Trials have taken a card since this day (before, they were free with no card) */
const CARD_TRIALS_FROM = '2026-11-29'
const FILTERS = ['submitted', 'paid', 'refunded', 'trial', 'all'] as const
type Filter = typeof FILTERS[number]

// Superadmin → Payments: waiting for review, paid, refunded or everything,
// with the count of each tab and the money taken. Free trials (7 days of
// Plus, no money) are listed too, so a plan with no payment behind it can be
// told apart from a sale
export default defineEventHandler(async (event) => {
  requireSuperadmin(event)
  const asked = String(getQuery(event).status || 'submitted')
  const filter: Filter = (FILTERS as readonly string[]).includes(asked) ? asked as Filter : 'submitted'
  const where = filter === 'all' || filter === 'trial' ? '' : `WHERE p.status = '${filter}'`
  const db = getDB(event)
  const [list, summary, packs, trials] = await db.batch([
    db.prepare(`${PAYMENT_SELECT} ${where} ORDER BY COALESCE(p.submitted_at, p.paid_at, p.created_at) DESC LIMIT 200`),
    db.prepare(`
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN status = 'submitted' THEN 1 ELSE 0 END) AS submitted,
        SUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END) AS paid,
        SUM(CASE WHEN status = 'refunded' THEN 1 ELSE 0 END) AS refunded,
        COALESCE(SUM(CASE WHEN status = 'paid' THEN amount_usd END), 0) AS paidUsd,
        COALESCE(SUM(CASE WHEN status = 'paid' AND amount_usd IS NULL THEN amount END), 0) AS paidVnd,
        COALESCE(SUM(CASE WHEN status = 'paid' AND date(paid_at) >= date('now', '-29 days') THEN amount_usd END), 0) AS paidUsd30,
        COALESCE(SUM(CASE WHEN status = 'refunded' THEN amount_usd END), 0) AS refundedUsd
      FROM payments
    `),
    // Room packs bought by card: their own table, shown here as paid sales
    db.prepare(`
      SELECT r.user_id, r.pack_id, r.source, r.order_ref, r.amount_usd, r.created_at, pr.email, pr.name, pr.avatar
      FROM room_packs r LEFT JOIN profiles pr ON pr.id = r.user_id
      WHERE r.amount_usd > 0
      ORDER BY r.created_at DESC
    `),
    // Accounts that took the free trial, and whether they paid afterwards
    db.prepare(`
      SELECT pr.id, pr.email, pr.name, pr.avatar, pr.plan, pr.plan_expires_at, pr.created_at,
        (SELECT MIN(paid_at) FROM payments WHERE user_id = pr.id AND status = 'paid') AS first_paid,
        (SELECT subject || char(10) || message FROM feedback WHERE user_id = pr.id AND type = 'cancel' ORDER BY id DESC LIMIT 1) AS cancel_note,
        s.status AS sub_status, s.created_at AS sub_created, COALESCE(s.renews_at, s.ends_at) AS sub_ends
      FROM profiles pr
      -- A trial by card is the account's first Creem subscription, from when trials took a card
      LEFT JOIN subscriptions s ON s.id = (SELECT id FROM subscriptions WHERE user_id = pr.id AND id LIKE 'sub_%' ORDER BY created_at LIMIT 1)
        AND s.created_at >= '${CARD_TRIALS_FROM}'
      WHERE pr.trial_used = 1
    `),
  ])
  const packRows = (packs?.results ?? []) as {
    user_id: string; pack_id: string; source: string; order_ref: string | null; amount_usd: number
    created_at: string; email: string | null; name: string | null; avatar: string | null
  }[]
  const s = (summary?.results?.[0] ?? {}) as Record<string, number>
  const days30 = Date.now() - 30 * 86400_000
  const packUsd = packRows.reduce((sum, r) => sum + r.amount_usd, 0)
  const packUsd30 = packRows.filter(r => new Date(`${r.created_at.replace(' ', 'T')}Z`).getTime() >= days30).reduce((sum, r) => sum + r.amount_usd, 0)
  function countsOf() {
    return {
      submitted: s.submitted || 0,
      paid: (s.paid || 0) + packRows.length,
      refunded: s.refunded || 0,
      trial: trialRows.length,
      all: (s.total || 0) + packRows.length + trialRows.length,
    }
  }
  function totalsOf() {
    return {
      paidUsd: (s.paidUsd || 0) + packUsd,
      paidVnd: s.paidVnd || 0,
      paidUsd30: (s.paidUsd30 || 0) + packUsd30,
      refundedUsd: s.refundedUsd || 0,
    }
  }
  const packPayments = packRows.map(r => ({
    id: `pack:${r.user_id}:${r.pack_id}`,
    userId: r.user_id,
    email: r.email,
    name: r.name,
    avatar: r.avatar,
    plan: null,
    period: null,
    product: `pack:${r.pack_id}`,
    method: r.source,
    amount: 0,
    amountUsd: r.amount_usd,
    code: (r.order_ref ?? '').replace(/^(creem|lemon):order:/, ''),
    status: 'paid',
    network: null,
    token: null,
    txHash: null,
    check: null,
    checkText: null,
    createdAt: r.created_at,
    submittedAt: null,
    reviewedAt: null,
    paidAt: r.created_at,
  }))
  const trialRows = (trials?.results ?? []) as {
    id: string; email: string | null; name: string | null; avatar: string | null; plan: string | null
    plan_expires_at: string | null; created_at: string; first_paid: string | null
    cancel_note: string | null; sub_status: string | null; sub_created: string | null; sub_ends: string | null
  }[]
  // SQLite's "YYYY-MM-DD HH:MM:SS", like the other rows' dates
  const sqlTime = (ms: number) => new Date(ms).toISOString().slice(0, 19).replace('T', ' ')
  const trialPayments = trialRows.map((t) => {
    if (t.sub_status) return cardTrial(t)
    const ends = t.plan_expires_at ? Date.parse(t.plan_expires_at) : NaN
    const stillTrial = !t.first_paid && t.plan === TRIAL_PLAN && Number.isFinite(ends)
    // No start is stored: while the plan is still the trial's, it began TRIAL_DAYS before it ends
    const started = stillTrial ? sqlTime(ends - TRIAL_DAYS * 86400_000) : null
    const status = t.first_paid ? 'converted' : stillTrial && ends > Date.now() ? 'trial' : 'trial_ended'
    return {
      id: `trial:${t.id}`,
      userId: t.id,
      email: t.email,
      name: t.name,
      avatar: t.avatar,
      plan: TRIAL_PLAN,
      period: null,
      product: 'trial',
      method: 'trial',
      amount: 0,
      amountUsd: 0,
      code: '',
      status,
      network: null,
      token: null,
      txHash: null,
      check: null,
      checkText: null,
      createdAt: started ?? t.created_at,
      submittedAt: null,
      reviewedAt: null,
      paidAt: null,
      /** When the trial ends (while it's still the account's plan) */
      trialEndsAt: stillTrial ? t.plan_expires_at : null,
      /** Paid for a plan after the trial */
      firstPaidAt: t.first_paid,
    }
  })
  /** A trial by card (Creem): charged when it ends unless cancelled first */
  function cardTrial(t: typeof trialRows[number]) {
    const ends = t.sub_ends && Date.parse(t.sub_ends) > Date.now() ? t.sub_ends : null
    const status = t.first_paid ? 'converted'
      : t.sub_status === 'on_trial' && ends ? 'trial'
        : t.sub_status === 'cancelled' && ends ? 'trial_cancelled'
          : 'trial_ended'
    return {
      ...base(t),
      method: 'card_trial',
      status,
      createdAt: t.sub_created ?? t.created_at,
      trialEndsAt: t.first_paid ? null : ends,
    }
  }
  function cancelNote(note: string | null) {
    if (!note) return null
    const [subject = '', ...rest] = note.split('\n')
    const reasons = subject.split(' · ').pop()
    const message = rest.join('\n')
    return [reasons !== '-' ? reasons : '', message !== '-' ? `“${message}”` : ''].filter(Boolean).join(' · ') || null
  }
  function base(t: typeof trialRows[number]) {
    return {
      id: `trial:${t.id}`, userId: t.id, email: t.email, name: t.name, avatar: t.avatar,
      plan: TRIAL_PLAN, period: null, product: 'trial', amount: 0, amountUsd: 0, code: '',
      network: null, token: null, txHash: null, check: null, checkText: null,
      submittedAt: null, reviewedAt: null, paidAt: null, firstPaidAt: t.first_paid,
      /** Why they cancelled (the cancel form): reasons, then what they wrote */
      cancelNote: cancelNote(t.cancel_note),
    }
  }
  if (filter === 'trial') {
    return {
      counts: countsOf(),
      totals: totalsOf(),
      payments: trialPayments.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    }
  }
  const results = (list?.results ?? []) as PaymentRow[]
  const products = await paymentProducts(event, results.map(p => p.id))
  const withPacks = filter === 'all' || filter === 'paid'
  const rows = results.map((p) => {
      const check = parseCheck(p)
      return {
        id: p.id,
        userId: p.user_id,
        email: p.email,
        name: p.user_name ?? null,
        avatar: p.user_avatar ?? null,
        plan: p.plan,
        period: p.period,
        /** 'wedding': the Wedding pass */
        product: products.get(p.id) ?? null,
        method: p.method,
        amount: p.amount,
        amountUsd: p.amount_usd,
        code: p.code,
        status: p.status,
        network: p.network ? CRYPTO_NETWORK_BY_ID[p.network]?.name ?? p.network : null,
        token: p.token,
        txHash: p.tx_hash,
        check,
        checkText: p.method === 'crypto' ? describeCheck(check, p.amount_usd ?? 0) : null,
        createdAt: p.created_at,
        submittedAt: p.submitted_at,
        reviewedAt: p.reviewed_at,
        paidAt: p.paid_at,
      }
    })
  const sortKey = (p: { paidAt: string | null; submittedAt: string | null; createdAt: string }) => p.submittedAt || p.paidAt || p.createdAt
  return {
    counts: countsOf(),
    totals: totalsOf(),
    payments: [...rows, ...(withPacks ? packPayments : []), ...(filter === 'all' ? trialPayments : [])]
      .sort((a, b) => sortKey(b).localeCompare(sortKey(a))),
  }
})
