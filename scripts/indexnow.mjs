// Submit every page in perlink.to's sitemap to IndexNow (Bing and others).
// Run after a deploy that adds or changes marketing pages: pnpm indexnow
import { readFileSync } from 'node:fs'

const key = readFileSync(new URL('../server/utils/indexNow.ts', import.meta.url), 'utf8').match(/INDEXNOW_KEY = '([a-f0-9]+)'/)[1]
const xml = await (await fetch('https://perlink.to/sitemap.xml')).text()
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].replaceAll('&amp;', '&'))
for (let i = 0; i < urls.length; i += 10_000) {
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: 'perlink.to', key, keyLocation: `https://perlink.to/${key}.txt`, urlList: urls.slice(i, i + 10_000) }),
  })
  console.log(`IndexNow: ${Math.min(urls.length - i, 10_000)} URLs → ${res.status} ${await res.text()}`)
}
