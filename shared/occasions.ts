// The day a site was made for, so its owner can be reminded before it comes
// round again (server/utils/occasionReminders)

export const OCCASION_KINDS = ['birthday', 'anniversary', 'valentine', 'wedding', 'other'] as const
export type OccasionKind = typeof OCCASION_KINDS[number]

/** Days before the day that the reminder goes out */
export const REMIND_DAYS_BEFORE = 14

/** MM-DD */
export const isMonthDay = (value: unknown): value is string =>
  typeof value === 'string' && /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(value)

/** The next time MM-DD comes round, from a day (UTC midnight); 29 Feb falls on 28 Feb in other years */
export function nextOccurrence(monthDay: string, from: Date): Date {
  const [m, d] = monthDay.split('-').map(Number) as [number, number]
  const on = (year: number) => {
    const last = new Date(Date.UTC(year, m, 0)).getUTCDate()
    return new Date(Date.UTC(year, m - 1, Math.min(d, last)))
  }
  const thisYear = on(from.getUTCFullYear())
  return thisYear.getTime() >= from.getTime() ? thisYear : on(from.getUTCFullYear() + 1)
}

/** Today in Vietnam (UTC+7), as UTC midnight */
export function todayVietnam(now = Date.now()): Date {
  const t = new Date(now + 7 * 3600 * 1000)
  return new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()))
}
