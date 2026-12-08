// Where someone first came from, kept in a cookie from their first visit
// (plugins/signup-source.client) and saved on their profile once they've
// signed up (server/middleware/signup-source)

export const SOURCE_COOKIE = 'pl_src'
export const SOURCE_COOKIE_DAYS = 60
/** The cookie's value once it has been saved (or the person already had an account) */
export const SOURCE_DONE = 'done'

/** utm_medium of the "Made with Perlink" badge under a page and over a 3D room */
export const BADGE_MEDIUM = { page: 'badge', room: 'room-badge' } as const

/** A template id (app/data/pageTemplates) as carried in a link (?tpl=) */
export const TEMPLATE_ID = /^[a-z0-9-]{1,60}$/

export interface SignupSource {
  /** site, affiliate, email, search, social, referral, direct, or a utm_source */
  s: string
  /** view / badge / room-badge for a site, the host for search, social and referral, or a utm_medium */
  m?: string
  /** The site's address for a site, or a utm_campaign */
  c?: string
}

const SEARCH = /(^|\.)(google|bing|duckduckgo|yahoo|yandex|baidu|naver|coccoc|ecosia|search\.brave)\./
const SOCIAL = /(^|\.)(facebook|fb|instagram|tiktok|t|x|twitter|youtube|linkedin|zalo|pinterest|reddit|threads|messenger|lm\.facebook|l\.facebook|telegram)\.(com|me|co|net|org|vn)$/

/** The source for a first visit, from its query and the page it came from */
export function sourceOf(query: Record<string, unknown>, referrer: string, ownHost: string, siteName: string | null): SignupSource {
  const q = (key: string) => {
    const value = Array.isArray(query[key]) ? (query[key] as unknown[])[0] : query[key]
    return typeof value === 'string' && value ? value.slice(0, 80) : undefined
  }
  if (q('aff')) return { s: 'affiliate', c: q('aff') }
  const utm = q('utm_source')
  if (utm) return { s: utm, m: q('utm_medium'), c: q('utm_campaign') }
  // Landed on someone's site first
  if (siteName) return { s: 'site', m: 'view', c: siteName.slice(0, 80) }
  let host = ''
  try { host = referrer ? new URL(referrer).hostname.replace(/^www\./, '') : '' } catch { host = '' }
  if (!host || host === ownHost.replace(/^www\./, '')) return { s: 'direct' }
  if (SEARCH.test(host)) return { s: 'search', m: host }
  if (SOCIAL.test(host)) return { s: 'social', m: host }
  return { s: 'referral', m: host.slice(0, 80) }
}

/**
 * Whether a newer visit should replace the source kept so far. Only one case:
 * someone who first just saw a site (site/view) and later tapped a site's
 * badge. Their first visit (perlink.to/<site>) already set the cookie, so
 * without this a badge click on a perlink.to site would never be counted.
 */
export function upgradesSource(kept: SignupSource | null, next: SignupSource): boolean {
  return kept?.s === 'site' && kept.m === 'view' && next.s === 'site' && !!next.m && next.m !== 'view'
}

/** Groups sources for reports: a site seen or its badge, then the rest */
export function sourceGroup(source: string | null, medium: string | null): string {
  if (!source) return 'unknown'
  if (source === 'site') return medium === 'view' ? 'site_view' : 'site_badge'
  if (['affiliate', 'email', 'search', 'social', 'referral', 'direct'].includes(source)) return source
  return 'campaign'
}
