import { SOURCE_COOKIE, SOURCE_COOKIE_DAYS, SOURCE_DONE, sourceOf, upgradesSource, type SignupSource } from '#shared/signupSource'

// The first place a visitor came from (shared/signupSource), kept until they
// sign up; the server saves it on their profile (middleware/signup-source).
// Only on Perlink's own address: a custom domain is someone else's site.
export default defineNuxtPlugin(() => {
  const customDomain = useState<{ hostname: string } | null>('custom-domain')
  if (customDomain.value) return
  const raw = document.cookie.split('; ').find(c => c.startsWith(`${SOURCE_COOKIE}=`))?.slice(SOURCE_COOKIE.length + 1)
  if (raw && decodeURIComponent(raw) === SOURCE_DONE) return
  let kept: SignupSource | null = null
  if (raw) {
    try { kept = JSON.parse(decodeURIComponent(raw)) } catch { kept = null }
  }
  const route = useRouter().currentRoute.value
  const siteName = route.name === 'username' && typeof route.params.username === 'string' ? route.params.username : null
  const source = sourceOf(route.query, document.referrer, location.hostname, siteName)
  // The first source stays, except a site's badge tapped after just seeing a site
  if (raw && !upgradesSource(kept, source)) return
  document.cookie = `${SOURCE_COOKIE}=${encodeURIComponent(JSON.stringify(source))}; Max-Age=${SOURCE_COOKIE_DAYS * 86400}; Path=/; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`
})
