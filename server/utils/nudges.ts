import type { H3Event } from 'h3'
import { getDB } from './db'
import { sendEmail } from './email'
import { renderTemplate } from './emailTemplates'
import { SUPERADMIN_EMAIL } from './superadmin'
import { countryLanguage, greetingName } from './userLanguage'
import { hasOptOutColumn, unsubscribeUrl } from './unsubscribe'
import { APP_LANGUAGES, type AppLanguage } from '#shared/language'
import { PLAN_PRICES, PLAN_PRICES_USD, TRIAL_DAYS, TRIAL_PLAN, formatUsd } from '#shared/plans'

// One-time reminder emails, run by middleware/jobs about once an hour. Each
// one goes to a person once: every send is kept in mail_messages with its
// kind, which is also how we know it went out. At most 20 of each kind per
// run, never to the superadmin, only to active accounts with an email, and
// never two reminders of any kind within 3 days of each other. People who
// used the unsubscribe link (utils/unsubscribe) get none of them.
//
// nudge:trial_ended_feedback: a card trial ended 1 to 21 days ago without a
//   payment and the account is back on free: why, and Starter as a lighter plan.
// nudge:live_trial: on free, trial not used, a live site with 10+ views (or
//   2+ views and made 3+ days ago): the free trial of Plus.
// nudge:draft: first site made 2 to 30 days ago, nothing live: finish and publish.
// nudge:no_site: signed up 1 to 7 days ago, no site yet.
//
// The order above is the order they run in, so when someone fits two, the
// one closer to paying goes first and the 3-day gap holds the other back.

const BATCH = 20
const GAP_DAYS = 3
const UTM = 'utm_source=email&utm_medium=nudge'

interface Person { id: string; email: string; name: string | null; language: string | null; country: string | null }

/** The language they chose, else their country's, else English */
const languageOf = (p: Person): AppLanguage =>
  (APP_LANGUAGES as readonly string[]).includes(p.language ?? '') ? p.language as AppLanguage : countryLanguage(p.country) ?? 'en'

const LOCALE: Record<AppLanguage, string> = { en: 'en-US', vi: 'vi-VN', zh: 'zh-CN', ja: 'ja-JP', ko: 'ko-KR' }

const planName = (plan: string) => plan.charAt(0).toUpperCase() + plan.slice(1)

/** Starter's monthly price as they'd pay it: VND by bank in Vietnamese, else USD by card */
const starterPrice = (lang: AppLanguage) =>
  lang === 'vi' ? `${PLAN_PRICES.starter.monthly.toLocaleString('vi-VN')}đ` : formatUsd(PLAN_PRICES_USD.starter.monthly)

/**
 * Who may get reminder `kind` at all. Binds ?1 = superadmin email, ?2 = kind.
 * optOut: the column exists (migration 0044), so the unsubscribed are left out.
 */
const reachable = (optOut: boolean) => `
  p.email IS NOT NULL AND p.email != '' AND lower(p.email) != lower(?1)
  AND COALESCE(p.status, 'active') = 'active'
  ${optOut ? 'AND p.marketing_opt_out_at IS NULL' : ''}
  AND NOT EXISTS (SELECT 1 FROM mail_messages m WHERE m.kind = ?2 AND (m.user_id = p.id OR lower(m.to_email) = lower(p.email)))
  AND NOT EXISTS (SELECT 1 FROM mail_messages m WHERE m.kind LIKE 'nudge:%' AND m.created_at >= datetime('now', '-${GAP_DAYS} days')
    AND (m.user_id = p.id OR lower(m.to_email) = lower(p.email)))`

/** On the free plan right now: no plan, or the paid one has run out (plan_expires_at is ISO, so compared as dates) */
const FREE_NOW = `(p.plan IS NULL OR p.plan = 'free' OR (p.plan_expires_at IS NOT NULL AND julianday(p.plan_expires_at) <= julianday('now')))`

/** No card subscription still running (on trial, paid up, or cancelled but not over yet) */
const NO_RUNNING_SUB = `NOT EXISTS (SELECT 1 FROM subscriptions s2 WHERE s2.user_id = p.id
  AND (s2.status IN ('on_trial', 'active', 'past_due') OR (s2.status = 'cancelled' AND julianday(s2.ends_at) > julianday('now'))))`

const PERSON = 'p.id, p.email, p.name, p.language, p.country'

export async function runNudges(event: H3Event) {
  const optOut = await hasOptOutColumn(event)
  if (!optOut) console.warn('[nudges] profiles.marketing_opt_out_at missing (migration 0044): sending without unsubscribe links')
  const results = {
    trial_ended_feedback: await nudgeTrialEnded(event, optOut).catch(failed('trial_ended_feedback')),
    live_trial: await nudgeLiveTrial(event, optOut).catch(failed('live_trial')),
    draft: await nudgeDraft(event, optOut).catch(failed('draft')),
    no_site: await nudgeNoSite(event, optOut).catch(failed('no_site')),
  }
  return results
}

// One kind failing (e.g. a column a migration hasn't added yet) doesn't stop the others
const failed = (kind: string) => (error: unknown) => {
  console.error(`[nudges] ${kind} failed`, error instanceof Error ? error.message : error)
  return { candidates: 0, sent: 0 }
}

/** Renders and sends one reminder; true when it went out */
async function send(event: H3Event, person: Person, optOut: boolean, kind: string, opts: {
  template: string
  lang: AppLanguage
  vars: Record<string, string>
  buttonUrl: string
}) {
  const { subject, html, text } = await renderTemplate(event, opts.template, opts.lang, {
    vars: { name: greetingName(person.name, opts.lang), ...opts.vars },
    buttonUrl: opts.buttonUrl,
    // Only offer the way out once it can be saved
    unsubscribeUrl: optOut ? (await unsubscribeUrl(event, person.id)) ?? undefined : undefined,
  })
  return sendEmail(event, {
    from: 'Perlink <support@perlink.to>',
    replyTo: 'support@perlink.to',
    to: person.email,
    subject,
    html,
    text,
    kind: `nudge:${kind}`,
  })
}

async function sendAll<T extends Person>(kind: string, people: T[], each: (person: T) => Promise<boolean>) {
  let sent = 0
  for (const person of people) if (await each(person)) sent++
  if (people.length) console.log(`[nudges] ${kind}: ${sent}/${people.length} sent`)
  return { candidates: people.length, sent }
}

/** Signed up 1 to 7 days ago and no site yet */
async function nudgeNoSite(event: H3Event, optOut: boolean) {
  const { results } = await getDB(event).prepare(`
    SELECT ${PERSON}
    FROM profiles p
    WHERE ${reachable(optOut)}
      AND p.created_at <= datetime('now', '-1 day') AND p.created_at >= datetime('now', '-7 days')
      AND NOT EXISTS (SELECT 1 FROM bio_pages b WHERE b.user_id = p.id)
    ORDER BY p.created_at
    LIMIT ?3
  `).bind(SUPERADMIN_EMAIL, 'nudge:no_site', BATCH).all<Person>()
  return sendAll('no_site', results ?? [], person => send(event, person, optOut, 'no_site', {
    template: 'nudge_no_site',
    lang: languageOf(person),
    vars: {},
    buttonUrl: `https://perlink.to/dashboard/new?${UTM}&utm_campaign=no_site`,
  }))
}

/**
 * Made a site but never put one live: their first site is 2 to 30 days old
 * (older drafts are left alone) and none is published. The button opens the
 * draft they touched last.
 */
async function nudgeDraft(event: H3Event, optOut: boolean) {
  const { results } = await getDB(event).prepare(`
    SELECT ${PERSON}, b.username, b.title
    FROM profiles p
    JOIN bio_pages b ON b.id = (SELECT x.id FROM bio_pages x WHERE x.user_id = p.id ORDER BY x.updated_at DESC LIMIT 1)
    WHERE ${reachable(optOut)}
      AND NOT EXISTS (SELECT 1 FROM bio_pages x WHERE x.user_id = p.id AND x.is_published = 1)
      AND (SELECT julianday(MIN(x.created_at)) FROM bio_pages x WHERE x.user_id = p.id) BETWEEN julianday('now', '-30 days') AND julianday('now', '-2 days')
    ORDER BY p.created_at
    LIMIT ?3
  `).bind(SUPERADMIN_EMAIL, 'nudge:draft', BATCH).all<Person & { username: string; title: string | null }>()
  return sendAll('draft', results ?? [], person => send(event, person, optOut, 'draft', {
    template: 'nudge_draft',
    lang: languageOf(person),
    vars: { site: person.title?.trim() || person.username, link: `perlink.to/${person.username}` },
    buttonUrl: `https://perlink.to/dashboard/site/${encodeURIComponent(person.username)}?${UTM}&utm_campaign=draft`,
  }))
}

/**
 * Free, never trialled, and a live site people are opening: 10+ views, or
 * 2+ views on a site made 3+ days ago (a site has no published date; it's
 * live now and has been around that long). Their most viewed live site is
 * the one named.
 */
async function nudgeLiveTrial(event: H3Event, optOut: boolean) {
  const { results } = await getDB(event).prepare(`
    SELECT ${PERSON}, b.username, b.title, b.view_count
    FROM profiles p
    JOIN bio_pages b ON b.id = (SELECT x.id FROM bio_pages x WHERE x.user_id = p.id AND x.is_published = 1 ORDER BY x.view_count DESC LIMIT 1)
    WHERE ${reachable(optOut)}
      AND ${FREE_NOW} AND COALESCE(p.trial_used, 0) = 0 AND ${NO_RUNNING_SUB}
      AND b.view_count >= 2 AND (b.view_count >= 10 OR julianday(b.created_at) <= julianday('now', '-3 days'))
    ORDER BY b.view_count DESC
    LIMIT ?3
  `).bind(SUPERADMIN_EMAIL, 'nudge:live_trial', BATCH).all<Person & { username: string; title: string | null; view_count: number }>()
  return sendAll('live_trial', results ?? [], (person) => {
    const lang = languageOf(person)
    return send(event, person, optOut, 'live_trial', {
      template: 'nudge_live_trial',
      lang,
      vars: {
        site: person.title?.trim() || person.username,
        link: `perlink.to/${person.username}`,
        views: person.view_count.toLocaleString(LOCALE[lang]),
        plan: planName(TRIAL_PLAN),
        days: String(TRIAL_DAYS),
      },
      buttonUrl: `https://perlink.to/dashboard/upgrade?plan=${TRIAL_PLAN}&${UTM}&utm_campaign=live_trial`,
    })
  })
}

/**
 * A card trial that ended without paying: the trial was used, their latest
 * card subscription is cancelled or expired and ended 1 to 21 days ago,
 * nothing was ever paid, and the account is back on free. Those who already
 * wrote a note when cancelling (feedback 'cancel' on that subscription) told
 * us why, so they aren't asked again.
 */
async function nudgeTrialEnded(event: H3Event, optOut: boolean) {
  const { results } = await getDB(event).prepare(`
    SELECT ${PERSON}, s.plan AS trial_plan
    FROM profiles p
    JOIN subscriptions s ON s.id = (SELECT x.id FROM subscriptions x WHERE x.user_id = p.id AND x.id LIKE 'sub_%' ORDER BY x.updated_at DESC LIMIT 1)
    WHERE ${reachable(optOut)}
      AND COALESCE(p.trial_used, 0) = 1 AND ${FREE_NOW} AND ${NO_RUNNING_SUB}
      AND s.status IN ('cancelled', 'expired')
      AND julianday(COALESCE(s.ends_at, s.updated_at)) BETWEEN julianday('now', '-21 days') AND julianday('now', '-1 day')
      AND NOT EXISTS (SELECT 1 FROM payments pay WHERE pay.user_id = p.id AND pay.status = 'paid')
      AND NOT EXISTS (SELECT 1 FROM feedback f WHERE f.user_id = p.id AND f.type = 'cancel' AND f.message != '-' AND f.subject LIKE s.id || ' %')
    ORDER BY s.ends_at
    LIMIT ?3
  `).bind(SUPERADMIN_EMAIL, 'nudge:trial_ended_feedback', BATCH).all<Person & { trial_plan: string }>()
  return sendAll('trial_ended_feedback', results ?? [], (person) => {
    const lang = languageOf(person)
    return send(event, person, optOut, 'trial_ended_feedback', {
      template: 'nudge_trial_ended',
      lang,
      vars: { plan: planName(person.trial_plan || TRIAL_PLAN), price: starterPrice(lang) },
      buttonUrl: `https://perlink.to/dashboard/upgrade?plan=starter&${UTM}&utm_campaign=trial_ended_feedback`,
    })
  })
}
