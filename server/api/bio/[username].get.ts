import { BioRepository, publicBioPage } from '../../repositories/bioRepository'
import { AnalyticsRepository } from '../../repositories/analyticsRepository'
import { getAccountPlan } from '../../utils/plan'
import { PLAN_LIMITS, roomAllowed, showsBranding } from '#shared/plans'
import { cleanTracking } from '#shared/tracking'
import { gatedBioPage, siteGate } from '../../utils/siteAccess'
import { siteIndexable } from '../../utils/siteIndexing'
import { isSuperadmin } from '../../utils/superadmin'
import { isBot, parseDevice, hashIP, parseReferrer, parseUTMParams, detectSourceType } from '../../services/analytics'

export default defineEventHandler(async (event) => {
  const username = getRouterParam(event, 'username')
  const userAgent = getRequestHeader(event, 'user-agent') || ''
  const referer = getRequestHeader(event, 'referer') || null
  
  if (!username) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Username required'
    })
  }

  const bioRepo = new BioRepository(event)
  const bioPage = await bioRepo.findByUsername(username)

  // A draft is visible to the superadmin only (moderation, support): the
  // latest edits, never cached, indexed, tracked or sending the owner's pixels
  const adminPreview = !!bioPage && !bioPage.isPublished && isSuperadmin(event)
  if (!bioPage || (!bioPage.isPublished && !adminPreview)) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Bio page not found'
    })
  }
  if (adminPreview) {
    setResponseHeader(event, 'Cache-Control', 'private, no-store')
    const ownerPlan = await getAccountPlan(event, bioPage.userId).catch(() => null)
    const latest = { ...bioPage, ...(bioPage.draft ?? {}) }
    latest.themeConfig = { ...latest.themeConfig, tracking: undefined }
    return { bioPage: { ...publicBioPage(latest), showBranding: showsBranding(ownerPlan?.plan), indexable: false, adminPreview: true } }
  }

  // A password or an opening time: only the name and photo until then
  const gate = await siteGate(event, bioPage)
  if (gate) {
    setResponseHeader(event, 'Cache-Control', 'private, no-store')
    return { bioPage: gatedBioPage(bioPage, gate) }
  }

  // Free sites carry the "Made with Perlink" badge
  const ownerPlan = await getAccountPlan(event, bioPage.userId).catch(() => null)
  // Pixels and Google tags run while the plan has them, and only as valid IDs
  const tracking = ownerPlan && PLAN_LIMITS[ownerPlan.plan].tracking ? cleanTracking(bioPage.themeConfig?.tracking) : null
  bioPage.themeConfig = { ...bioPage.themeConfig, tracking: tracking ?? undefined }
  // The 3D room is for paid plans (and sites that opened in 3D before): the
  // others show their page only, e.g. after a paid plan ends
  if (!roomAllowed(ownerPlan?.plan, bioPage.roomKept)) {
    bioPage.themeConfig = { ...bioPage.themeConfig, pageMode: '2d', roomButton: false, room: undefined } as typeof bioPage.themeConfig
    bioPage.roomThumbnailUrl = null
  }
  // Template sample photos saved as JPG (sites made before their WebP
  // versions) go out as the WebP ones, a third of the size
  // Thin or untouched-template sites ask search engines not to index them (utils/siteIndexing)
  const indexable = siteIndexable({
    username: bioPage.username,
    title: bioPage.title,
    bio: bioPage.bio,
    blockCount: (bioPage.blocks ?? []).filter(block => !block.hidden).length,
  })
  const page = JSON.parse(JSON.stringify({ ...publicBioPage(bioPage), showBranding: showsBranding(ownerPlan?.plan), indexable })
    .replace(/(\/images\/templates\/photos\/[a-z0-9-]+)\.jpg/g, '$1.webp'))

  // For bots: track as bot view (deduplicated per bot per day), then return data
  if (isBot(userAgent)) {
    // Track bot view (non-blocking, 1 per bot type per bio page per day)
    const trackBotView = async () => {
      try {
        const analyticsRepo = new AnalyticsRepository(event)
        const now = new Date().toISOString()
        const today = now.split('T')[0]
        const botName = userAgent.split('/')[0]?.toLowerCase() || 'bot'
        const botHash = `bot:${botName}:${today}`

        // Only record if this bot hasn't visited this bio page today
        const isUnique = await analyticsRepo.isUniqueClick(bioPage.id, botHash)
        if (!isUnique) return

        const referrer = parseReferrer(referer)
        await analyticsRepo.createClickEvent({
          link_id: bioPage.id,
          link_type: 'bio',
          timestamp: now,
          country: getRequestHeader(event, 'cf-ipcountry') || null,
          city: getRequestHeader(event, 'cf-ipcity') || null,
          device: 'Bot',
          os: 'Bot',
          browser: botName,
          referrer,
          referrer_full: referer,
          utm_source: null,
          utm_medium: null,
          utm_campaign: null,
          ip_hash: botHash,
          user_agent: userAgent,
          is_bot: true,
          is_unique: true,
          source_type: 'direct',
        })
      } catch (e) {
        // Silent fail
      }
    }
    const cfContext = event.context.cloudflare?.context
    if (cfContext?.waitUntil) {
      cfContext.waitUntil(trackBotView())
    } else {
      await trackBotView()
    }

    return {
      bioPage: page
    }
  }

  // Track page view analytics (non-blocking)
  const trackView = async () => {
    try {
      const analyticsRepo = new AnalyticsRepository(event)
      const now = new Date().toISOString()
      const today = now.split('T')[0]

      // Get geo from Cloudflare request headers
      const country = getRequestHeader(event, 'cf-ipcountry') || null
      const city = getRequestHeader(event, 'cf-ipcity') || null

      // Get client IP
      const cfIp = getRequestHeader(event, 'cf-connecting-ip')
      const forwardedIp = getRequestHeader(event, 'x-forwarded-for')?.split(',')[0]?.trim()
      const ip = cfIp || forwardedIp || '0.0.0.0'

      const ipHash = await hashIP(ip, today)
      const { device, os, browser } = parseDevice(userAgent)
      const referrer = parseReferrer(referer)
      const requestUrl = getRequestURL(event).toString()
      const utmParams = parseUTMParams(requestUrl)
      const sourceType = detectSourceType(requestUrl, referer)

      // Check uniqueness
      const isUnique = await analyticsRepo.isUniqueClick(bioPage.id, ipHash)

      await analyticsRepo.createClickEvent({
        link_id: bioPage.id,
        link_type: 'bio',
        timestamp: now,
        country,
        city,
        device,
        os,
        browser,
        referrer,
        referrer_full: referer,
        utm_source: utmParams.utm_source,
        utm_medium: utmParams.utm_medium,
        utm_campaign: utmParams.utm_campaign,
        ip_hash: ipHash,
        user_agent: userAgent,
        is_bot: false,
        is_unique: isUnique,
        source_type: sourceType,
      })

      // Also increment legacy view count
      await bioRepo.incrementViewCount(bioPage.id)
    } catch (e) {
      // Silent fail — never block the response
    }
  }

  // Use waitUntil if available (Cloudflare Workers), otherwise await
  const cfContext = event.context.cloudflare?.context
  if (cfContext?.waitUntil) {
    cfContext.waitUntil(trackView())
  } else {
    await trackView()
  }

  return {
    bioPage: page
  }
})
