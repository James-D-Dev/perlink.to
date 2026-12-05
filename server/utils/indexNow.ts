import type { H3Event } from 'h3'

// IndexNow (Bing, Yandex, Seznam, Naver…; ChatGPT search and Copilot read
// Bing's index): tell them a page changed instead of waiting to be crawled.
// The key is public by design; it is served at /<key>.txt to prove the site
// is ours.

export const INDEXNOW_KEY = 'f0f7ed54e4875f5cf0a613de809a25eb'
const HOST = 'perlink.to'

/** Submit pages (absolute perlink.to URLs). Never throws: a failed ping only means a later crawl */
export async function submitIndexNow(urls: string[]) {
  const urlList = [...new Set(urls)].filter(url => url.startsWith(`https://${HOST}/`)).slice(0, 10_000)
  if (!urlList.length) return
  try {
    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host: HOST, key: INDEXNOW_KEY, keyLocation: `https://${HOST}/${INDEXNOW_KEY}.txt`, urlList }),
    })
    if (!res.ok && res.status !== 202) console.warn('[indexnow]', res.status, await res.text().catch(() => ''))
  } catch (error) {
    console.warn('[indexnow] failed', error)
  }
}

/** Submit after the response, on production only (dev and previews are not perlink.to) */
export function pingIndexNow(event: H3Event, urls: string[]) {
  if (import.meta.dev || getRequestHost(event, { xForwardedHost: true }) !== HOST) return
  const ctx = event.context.cloudflare?.context as { waitUntil?: (p: Promise<unknown>) => void } | undefined
  const job = submitIndexNow(urls)
  if (ctx?.waitUntil) ctx.waitUntil(job)
}
