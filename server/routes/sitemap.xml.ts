import { PAGE_TEMPLATES } from '../../app/data/pageTemplates'
import { LANG_SETS, alternateLinks } from '../../app/data/langPaths'
import { getDB } from '../utils/db'
import { siteIndexable } from '../utils/siteIndexing'

const SITE = 'https://perlink.to'

/** Public marketing pages in every language they have, then every published site and its blog posts */
const STATIC_PAGES = [...LANG_SETS.flatMap(set => Object.values(set)), '/3d-room-packs', '/trends', '/pricing', '/terms', '/privacy', '/refund', '/cookie-notice']

/** Pages with an address per language, linked to each other (hreflang) */
function languages(path: string) {
  return alternateLinks(path).map(link => `<xhtml:link rel="alternate" hreflang="${link.hreflang}" href="${link.href}"/>`).join('')
}

/** Every template's preview page */
const TEMPLATE_IDS = PAGE_TEMPLATES.map(t => t.id)

const escapeXml = (value: string) => value.replace(/[<>&'"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]!)

export default defineEventHandler(async (event) => {
  let sites: { username: string; updated_at: string | null }[] = []
  let posts: { username: string; slug: string; updated_at: string | null }[] = []
  // Published, open sites that pass the bar for indexing (utils/siteIndexing);
  // password-protected ones stay out. If the password column is missing (a
  // database without that migration), the same query without it
  const visibleBlocks = `(SELECT COUNT(*) FROM json_each(CASE WHEN json_valid(blocks) THEN blocks ELSE '[]' END) WHERE COALESCE(json_extract(value, '$.hidden'), 0) = 0)`
  const loadSites = (open: string) => getDB(event)
    .prepare(`SELECT username, title, bio, updated_at, ${visibleBlocks} AS block_count
      FROM bio_pages WHERE is_published = 1 ${open} ORDER BY updated_at DESC LIMIT 5000`)
    .all<{ username: string; title: string | null; bio: string | null; updated_at: string | null; block_count: number }>()
  const loadPosts = (open: string) => getDB(event)
    .prepare(`SELECT b.username, p.slug, p.updated_at FROM posts p JOIN bio_pages b ON b.id = p.bio_page_id
      WHERE p.status = 'published' AND b.is_published = 1 ${open} ORDER BY p.published_at DESC LIMIT 5000`)
    .all<{ username: string; slug: string; updated_at: string | null }>()
  for (const open of ['AND access_hash IS NULL', '']) {
    try {
      const result = await loadSites(open)
      sites = (result.results ?? []).filter(site => siteIndexable({ username: site.username, title: site.title, bio: site.bio, blockCount: site.block_count }))
      // Blog posts only of sites that are indexed themselves
      const indexed = new Set(sites.map(site => site.username))
      posts = ((await loadPosts(open.replace('access_hash', 'b.access_hash'))).results ?? []).filter(post => indexed.has(post.username))
      break
    } catch (error) {
      console.error('[sitemap] Failed to load published sites', error)
    }
  }
  const lastmod = (value: string | null) => (value ? `<lastmod>${new Date(value).toISOString()}</lastmod>` : '')

  // The showcase only once someone is on it (empty, it asks not to be indexed)
  let showcaseListed = false
  try {
    showcaseListed = !!(await getDB(event).prepare('SELECT 1 FROM bio_pages WHERE showcase_opt_in_at IS NOT NULL AND is_published = 1 AND removed_at IS NULL AND access_hash IS NULL LIMIT 1').first())
  } catch {
    // Column missing before migration 0051
  }
  const showcasePaths = new Set(Object.values(LANG_SETS.find(set => set.en === '/showcase') ?? {}))

  const urls = [
    ...STATIC_PAGES.filter(path => showcaseListed || !showcasePaths.has(path)).map(path => `<url><loc>${SITE}${path}</loc>${languages(path)}</url>`),
    ...TEMPLATE_IDS.map(id => `<url><loc>${SITE}/templates/${escapeXml(encodeURIComponent(id))}</loc></url>`),
    ...sites.map(site => `<url><loc>${SITE}/${escapeXml(encodeURIComponent(site.username))}</loc>${lastmod(site.updated_at)}</url>`),
    ...[...new Set(posts.map(p => p.username))].map(username => `<url><loc>${SITE}/${escapeXml(encodeURIComponent(username))}/blog</loc></url>`),
    ...posts.map(post => `<url><loc>${SITE}/${escapeXml(encodeURIComponent(post.username))}/blog/${escapeXml(encodeURIComponent(post.slug))}</loc>${lastmod(post.updated_at)}</url>`),
  ]

  setResponseHeaders(event, {
    'Content-Type': 'application/xml; charset=utf-8',
    'Cache-Control': 'public, max-age=3600',
  })
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls.join('')}</urlset>\n`
})
