import { getDB } from '../utils/db'
import { siteIndexable } from '../utils/siteIndexing'

// perlink.to/showcase: sites whose owners said yes to being listed (their
// settings, migration 0051). Only what anyone can already see: published,
// not taken down, no password (a paused site has one too), open now (no
// opening time still ahead), at a real address, and made the owner's own
// (not a template's sample name and words, see utils/siteIndexing).

export interface ShowcaseSite {
  username: string
  title: string
  bio: string
  avatarUrl: string | null
  /** The page's main colour and background, for the card */
  color: string | null
  background: string | null
  /** The 3D room's picture, when the site opens in 3D and has no unpublished edits */
  roomPosterUrl: string | null
}

const MAX = 60

const hex = (value: unknown) => (typeof value === 'string' && /^#[0-9a-f]{3,8}$/i.test(value) ? value : null)

export default defineEventHandler(async (event) => {
  // Opt-ins don't need to show up the very minute they're made
  setResponseHeader(event, 'Cache-Control', 'public, max-age=300')
  const visibleBlocks = `(SELECT COUNT(*) FROM json_each(CASE WHEN json_valid(blocks) THEN blocks ELSE '[]' END) WHERE COALESCE(json_extract(value, '$.hidden'), 0) = 0)`
  let rows: {
    username: string; title: string | null; bio: string | null; avatar_url: string | null
    theme_config: string | null; has_draft: number; room_thumbnail_url: string | null; block_count: number
  }[] = []
  try {
    const result = await getDB(event).prepare(`
      SELECT username, title, bio, avatar_url, theme_config, draft IS NOT NULL AS has_draft, room_thumbnail_url, ${visibleBlocks} AS block_count
      FROM bio_pages
      WHERE showcase_opt_in_at IS NOT NULL
        AND is_published = 1
        AND removed_at IS NULL
        AND access_hash IS NULL
      ORDER BY showcase_opt_in_at DESC
      LIMIT ${MAX * 2}`).all<typeof rows[number]>()
    rows = result.results ?? []
  } catch (error) {
    // Column missing before migration 0051: nobody has said yes yet
    console.error('[showcase] Failed to load sites', error)
    return { sites: [] as ShowcaseSite[] }
  }

  const now = Date.now()
  const sites: ShowcaseSite[] = []
  for (const row of rows) {
    let theme: Record<string, any> = {}
    try { theme = row.theme_config ? JSON.parse(row.theme_config) : {} } catch { /* unreadable theme: defaults */ }
    // A temporary address (not chosen yet), or an opening time still ahead
    if (theme.tempAddress) continue
    if (typeof theme.opensAt === 'string' && Date.parse(theme.opensAt) > now) continue
    if (!siteIndexable({ username: row.username, title: row.title, bio: row.bio, blockCount: row.block_count })) continue
    sites.push({
      username: row.username,
      title: (row.title || row.username).slice(0, 80),
      bio: (row.bio || '').slice(0, 160),
      avatarUrl: row.avatar_url || null,
      color: hex(theme.colors?.primary),
      background: theme.background?.type === 'solid' || theme.background?.type === 'gradient' ? hex(theme.background?.color) : null,
      roomPosterUrl: theme.pageMode === '3d' && !row.has_draft ? row.room_thumbnail_url || null : null,
    })
    if (sites.length >= MAX) break
  }
  return { sites }
})
