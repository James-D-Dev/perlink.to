import { getDB } from "../../../utils/db"
import { requireSuperadmin } from "../../../utils/superadmin"
import { effectivePlan } from "#shared/plans"

export default defineEventHandler(async (event) => {
  requireSuperadmin(event)

  const db = getDB(event)

  try {
    // Fetch all users with content counts
    const result = await db.prepare(`
      SELECT
        p.id,
        p.email,
        p.username,
        p.name,
        p.avatar,
        p.plan,
        p.plan_expires_at as planExpiresAt,
        p.status,
        p.created_at as createdAt,
        p.last_active_at as lastActiveAt,
        -- Before last_active_at was kept: the last edit of one of their sites
        (SELECT MAX(MAX(COALESCE(b.updated_at, ''), COALESCE(b.draft_updated_at, ''))) FROM bio_pages b WHERE b.user_id = p.id) as lastEditAt,
        (SELECT COUNT(*) FROM bio_pages b WHERE b.user_id = p.id) as bioCount,
        (SELECT COUNT(*) FROM bio_pages b WHERE b.user_id = p.id AND b.is_published = 1 AND b.removed_at IS NULL) as liveCount,
        (SELECT COUNT(*) FROM links l WHERE l.user_id = p.id) as linkCount,
        (SELECT COUNT(*) FROM qr_codes q WHERE q.user_id = p.id) as qrCount,
        (SELECT GROUP_CONCAT(DISTINCT a.provider) FROM auth_accounts a WHERE a.user_id = p.id) as providers
      FROM profiles p
      ORDER BY p.created_at DESC
    `).all()

    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000

    const users = ((result.results || []) as any[]).map(u => ({
      id: u.id,
      email: u.email,
      username: u.username || null,
      name: u.name || u.username || null,
      avatar: u.avatar || null,
      // The plan as it counts now: a trial or period that has ended is Free
      plan: effectivePlan(u.plan, u.planExpiresAt),
      status: u.status || 'active',
      createdAt: u.createdAt,
      // Seen using the app; else (not seen since it was kept) a guess from their last site edit or signup
      lastActiveAt: u.lastActiveAt || [u.lastEditAt, u.createdAt].filter(Boolean).sort().at(-1) || null,
      lastActiveGuess: !u.lastActiveAt,
      bioCount: u.bioCount || 0,
      // Sites live now; the rest are drafts (or taken down)
      liveCount: u.liveCount || 0,
      linkCount: u.linkCount || 0,
      qrCount: u.qrCount || 0,
      // Google sign-ins aren't in auth_accounts: an email account with no other provider is Google
      providers: u.providers ? String(u.providers).split(',') : (u.email ? ['google'] : []),
    }))

    return {
      users,
      stats: {
        total: users.length,
        active: users.filter(u => u.status === 'active').length,
        banned: users.filter(u => u.status === 'banned').length,
        paid: users.filter(u => u.plan !== 'free').length,
        newThisWeek: users.filter(u => u.createdAt && new Date(u.createdAt).getTime() >= weekAgo).length,
      },
    }
  } catch (error: any) {
    console.error('Failed to fetch users:', error)
    throw createError({
      statusCode: 500,
      statusMessage: `Failed to fetch users: ${error.message}`,
    })
  }
})
