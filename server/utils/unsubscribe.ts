import type { H3Event } from 'h3'
import { getDB } from './db'

// The way out of Perlink's tips and offers (utils/nudges). Each of those
// emails carries a link with the account id and a signature, so the link
// works without signing in and nobody can turn off someone else's emails.
// It sets profiles.marketing_opt_out_at (migration 0044); until that column
// exists, nudges go out without the link, as they did before.

const enc = new TextEncoder()

const secretOf = (event: H3Event) => String((useRuntimeConfig(event).session as { password?: string } | undefined)?.password || '')

async function sign(secret: string, userId: string) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const bytes = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(`unsubscribe:${userId}`)))
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** The unsubscribe link for an account, or null when there's no secret to sign it with */
export async function unsubscribeUrl(event: H3Event, userId: string) {
  const secret = secretOf(event)
  if (!secret) return null
  return `https://perlink.to/api/email/unsubscribe?u=${encodeURIComponent(userId)}&t=${await sign(secret, userId)}`
}

/** Whether a link's signature is right for that account */
export async function verifyUnsubscribe(event: H3Event, userId: string, token: string) {
  const secret = secretOf(event)
  if (!secret || !userId || !token) return false
  const expected = await sign(secret, userId)
  // Same length and every character the same, without stopping early
  if (expected.length !== token.length) return false
  let diff = 0
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ token.charCodeAt(i)
  return diff === 0
}

/** Whether profiles has the opt-out column yet (migration 0044 applied) */
export async function hasOptOutColumn(event: H3Event) {
  return getDB(event).prepare('SELECT marketing_opt_out_at FROM profiles LIMIT 1').first().then(() => true, () => false)
}
