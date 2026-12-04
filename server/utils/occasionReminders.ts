import type { H3Event } from 'h3'
import { getDB } from './db'
import { sendEmail } from './email'
import { renderTemplate } from './emailTemplates'
import { countryLanguage, greetingName } from './userLanguage'
import { APP_LANGUAGES, LANGUAGE_INFO, type AppLanguage } from '#shared/language'
import { REMIND_DAYS_BEFORE, nextOccurrence, todayVietnam, type OccasionKind } from '#shared/occasions'

// "Your special day is coming": 14 days before the day a site was made for
// (bio_pages.occasion_date, set in the site's settings), its owner gets the
// "Special day coming" template, once a year (occasion_reminded_year). Run
// by middleware/zz-jobs about once an hour, at most 20 per run.

const BATCH = 20

const OCCASION_WORDS: Record<AppLanguage, Record<OccasionKind, string>> = {
  en: { birthday: 'birthday', anniversary: 'anniversary', valentine: 'Valentine’s Day', wedding: 'wedding anniversary', other: 'special day' },
  vi: { birthday: 'sinh nhật', anniversary: 'ngày kỷ niệm', valentine: 'Valentine', wedding: 'kỷ niệm ngày cưới', other: 'ngày đặc biệt' },
  zh: { birthday: '生日', anniversary: '纪念日', valentine: '情人节', wedding: '结婚纪念日', other: '特别的日子' },
  ja: { birthday: '誕生日', anniversary: '記念日', valentine: 'バレンタインデー', wedding: '結婚記念日', other: '特別な日' },
  ko: { birthday: '생일', anniversary: '기념일', valentine: '발렌타인데이', wedding: '결혼기념일', other: '특별한 날' },
}

interface Row {
  id: string
  title: string | null
  username: string
  kind: string | null
  date: string
  reminded: number | null
  email: string
  name: string | null
  language: string | null
  country: string | null
}

export async function runOccasionReminders(event: H3Event) {
  const db = getDB(event)
  const today = todayVietnam()
  // Days MM-DD from today to 14 days ahead (SQLite can't do the year wrap well)
  const days: string[] = []
  for (let i = 0; i <= REMIND_DAYS_BEFORE; i++) {
    const d = new Date(today.getTime() + i * 86400000)
    days.push(`${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`)
  }
  // 29 Feb sites in other years: their day falls on 28 Feb
  if (days.includes('02-28')) days.push('02-29')

  const { results } = await db.prepare(`
    SELECT b.id, b.title, b.username, b.occasion_kind AS kind, b.occasion_date AS date, b.occasion_reminded_year AS reminded,
      p.email, p.name, p.language, p.country
    FROM bio_pages b JOIN profiles p ON p.id = b.user_id
    WHERE b.occasion_date IN (${days.map(() => '?').join(',')})
      AND p.email IS NOT NULL AND p.email != '' AND COALESCE(p.status, 'active') = 'active'
    LIMIT 200
  `).bind(...days).all<Row>()

  let sent = 0
  let tried = 0
  for (const row of results ?? []) {
    const on = nextOccurrence(row.date, today)
    const year = on.getUTCFullYear()
    if (row.reminded === year) continue
    if (tried++ >= BATCH) break
    // Marked first, so a failed send isn't retried every hour
    await db.prepare('UPDATE bio_pages SET occasion_reminded_year = ? WHERE id = ?').bind(year, row.id).run()
    const lang: AppLanguage = (APP_LANGUAGES as readonly string[]).includes(row.language ?? '') ? row.language as AppLanguage : countryLanguage(row.country) ?? 'en'
    const kind = (row.kind && row.kind in OCCASION_WORDS.en ? row.kind : 'other') as OccasionKind
    const date = on.toLocaleDateString(lang === 'en' ? 'en-GB' : LANGUAGE_INFO[lang].intl, { day: 'numeric', month: 'long', timeZone: 'UTC' })
    const { subject, html, text } = await renderTemplate(event, 'occasion_reminder', lang, {
      vars: { name: greetingName(row.name, lang), occasion: OCCASION_WORDS[lang][kind], site: row.title?.trim() || `perlink.to/${row.username}`, date },
      buttonUrl: `https://perlink.to/dashboard/new?utm_source=email&utm_medium=reminder&utm_campaign=occasion_${kind}`,
    })
    const ok = await sendEmail(event, {
      from: 'Perlink <support@perlink.to>',
      replyTo: 'support@perlink.to',
      to: row.email,
      subject,
      html,
      text,
      kind: 'remind:occasion',
    })
    if (ok) sent++
  }
  if (tried) console.log(`[jobs] occasion reminders: ${sent}/${tried} sent`)
  return { sent }
}
