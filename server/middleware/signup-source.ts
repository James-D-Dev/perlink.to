import { SOURCE_COOKIE, SOURCE_DONE, type SignupSource } from '#shared/signupSource'
import { getDB } from '../utils/db'

// Saves where a new account first came from (plugins/signup-source.client) on
// their first signed-in request, if the account is new (2 days) and has none
// yet. The cookie is then left as "done" (so it isn't set and read again on
// every visit). Runs after middleware/auth.
export default defineEventHandler(async (event) => {
  const user = event.context.user as { id?: string } | undefined
  if (!user?.id) return
  const raw = getCookie(event, SOURCE_COOKIE)
  if (!raw || raw === SOURCE_DONE) return
  setCookie(event, SOURCE_COOKIE, SOURCE_DONE, { path: '/', maxAge: 365 * 86400, sameSite: 'lax', secure: true })
  let source: SignupSource
  try {
    source = JSON.parse(raw)
  } catch {
    return
  }
  const text = (v: unknown) => (typeof v === 'string' && v ? v.slice(0, 80) : null)
  if (!text(source?.s)) return
  try {
    await getDB(event).prepare(`
      UPDATE profiles SET signup_source = ?, signup_medium = ?, signup_campaign = ?
      WHERE id = ? AND signup_source IS NULL AND created_at >= datetime('now', '-2 days')
    `).bind(text(source.s), text(source.m), text(source.c), user.id).run()
  } catch (error) {
    // The columns may not be there yet (migration 0043)
    console.error('[signup-source]', error)
  }
})
