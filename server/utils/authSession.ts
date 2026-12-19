import type { H3Event } from 'h3'
import { getDB } from './db'
import { LANGUAGE_COOKIE, toAppLanguage } from '#shared/language'

/** Logged-in cookies are re-issued (a fresh 30 days) at most this often, after re-checking the account */
const RENEW_AFTER_MS = 24 * 60 * 60 * 1000

interface SessionUser {
  id: string
  // None for TikTok sign-ins (and Facebook ones without an email)
  email: string | null
  username: string | null
  name?: string | null
  avatar?: string | null
}

/** Current session version and status of a profile, or null if it no longer exists */
async function accountState(event: H3Event, userId: string) {
  const row = await getDB(event)
    .prepare('SELECT session_version, status, language FROM profiles WHERE id = ?')
    .bind(userId)
    .first<{ session_version: number | null; status: string | null; language: string | null }>()
  return row ? { version: row.session_version ?? 1, status: row.status ?? 'active', language: row.language } : null
}

/**
 * End the session for this request too: clear the cookie in the response and
 * drop it from the request, so handlers that read the session later in the
 * same request (getUserSession) don't still see the user.
 */
async function endSession(event: H3Event) {
  await clearUserSession(event)
  const name = useRuntimeConfig(event).session?.name || 'nuxt-session'
  const header = event.node.req.headers.cookie
  if (header) {
    event.node.req.headers.cookie = header
      .split(';')
      .filter(part => part.trim().split('=')[0] !== name)
      .join(';')
  }
}

/**
 * Note where the account is used from (Cloudflare's country of the visitor),
 * on sign-in and on the daily renewal, so Superadmin → Users shows it. Kept
 * once known; never holds up the request.
 */
function rememberCountry(event: H3Event, userId: string) {
  const country = getHeader(event, 'cf-ipcountry')
  if (!country || !/^[A-Z]{2}$/.test(country) || country === 'XX' || country === 'T1') return
  const write = getDB(event)
    .prepare(`UPDATE profiles SET country = ? WHERE id = ? AND (country IS NULL OR country = '')`)
    .bind(country, userId)
    .run()
    .catch(error => console.error('[auth] country not saved', error))
  const ctx = event.context.cloudflare?.context
  if (ctx?.waitUntil) ctx.waitUntil(write)
}

const ACTIVE_EVERY_MS = 10 * 60 * 1000
const activeWritten = new Map<string, number>()

/**
 * Note that the account is in use (profiles.last_active_at), for Superadmin →
 * Users. At most every 10 minutes per account: remembered in this isolate, and
 * the UPDATE itself skips a recent value. Never holds up the request.
 */
export function rememberActive(event: H3Event, userId: string) {
  const now = Date.now()
  if (now - (activeWritten.get(userId) ?? 0) < ACTIVE_EVERY_MS) return
  activeWritten.set(userId, now)
  if (activeWritten.size > 5000) activeWritten.clear()
  const write = getDB(event)
    .prepare(`UPDATE profiles SET last_active_at = ? WHERE id = ? AND (last_active_at IS NULL OR last_active_at < ?)`)
    .bind(new Date(now).toISOString(), userId, new Date(now - ACTIVE_EVERY_MS).toISOString())
    .run()
    .catch(error => console.error('[auth] last active not saved', error))
  const ctx = event.context.cloudflare?.context
  if (ctx?.waitUntil) ctx.waitUntil(write)
}

/** Start a login session for a user (replaces any previous session cookie) */
export async function startUserSession(event: H3Event, user: SessionUser) {
  rememberCountry(event, user.id)
  rememberActive(event, user.id)
  const state = await accountState(event, user.id)
  // Signing in on a device brings the account's language with it
  if (state?.language) setCookie(event, LANGUAGE_COOKIE, toAppLanguage(state.language), { maxAge: 60 * 60 * 24 * 365, sameSite: 'lax', path: '/' })
  await replaceUserSession(event, {
    user: user as any,
    sessionVersion: state?.version ?? 1,
    renewedAt: Date.now(),
  })
}

/**
 * Sliding session: once a day a logged-in request re-checks the account and
 * re-issues the cookie, so active users stay signed in while sessions of
 * deleted, banned or signed-out-everywhere accounts end. Returns the user, or
 * null when the session was ended.
 */
export async function validateUserSession(event: H3Event) {
  const session = await getUserSession(event)
  const user = session.user as SessionUser | undefined
  if (!user) return null
  const version = session.sessionVersion as number | undefined
  // Cookies from before versions existed can't be checked: sign in again
  if (typeof version !== 'number') {
    await endSession(event)
    return null
  }
  const renewedAt = (session.renewedAt as number | undefined) ?? 0
  if (Date.now() - renewedAt < RENEW_AFTER_MS) return user

  const state = await accountState(event, user.id)
  if (!state || state.status === 'banned' || state.version !== version) {
    await endSession(event)
    return null
  }
  await replaceUserSession(event, { user: user as any, sessionVersion: version, renewedAt: Date.now() })
  rememberCountry(event, user.id)
  return user
}

/** Sign a user out on every device */
export async function revokeUserSessions(event: H3Event, userId: string) {
  await getDB(event)
    .prepare('UPDATE profiles SET session_version = COALESCE(session_version, 1) + 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
    .bind(userId)
    .run()
}
