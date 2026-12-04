import { z } from 'zod'
import { getDB } from '../../../../../utils/db'
import { requireOwnedSite } from '../../../../../utils/ownedSite'
import { OCCASION_KINDS, REMIND_DAYS_BEFORE, isMonthDay, nextOccurrence, todayVietnam } from '#shared/occasions'

const bodySchema = z.object({
  kind: z.enum(OCCASION_KINDS).nullable(),
  /** MM-DD, or null to stop the reminder */
  date: z.string().refine(isMonthDay).nullable(),
})

// Sets the day the site is for (or clears it). A day that is already within
// the reminder window this year isn't reminded about this year.
export default defineEventHandler(async (event) => {
  const site = await requireOwnedSite(event)
  const body = bodySchema.safeParse(await readBody(event))
  if (!body.success) throw createError({ statusCode: 400, statusMessage: 'Choose the day' })
  const { kind, date } = body.data
  let remindedYear: number | null = null
  if (date) {
    const today = todayVietnam()
    const next = nextOccurrence(date, today)
    if (next.getTime() - today.getTime() <= REMIND_DAYS_BEFORE * 86400000) remindedYear = next.getUTCFullYear()
  }
  await getDB(event)
    .prepare('UPDATE bio_pages SET occasion_kind = ?, occasion_date = ?, occasion_reminded_year = ? WHERE id = ?')
    .bind(date ? kind ?? 'other' : null, date, remindedYear, site.id)
    .run()
  return { kind: date ? kind ?? 'other' : null, date }
})
