import { SOURCE_COOKIE, SOURCE_COOKIE_DAYS, sourceOf } from '#shared/signupSource'

// The first place a visitor came from (shared/signupSource), kept until they
// sign up; the server saves it on their profile (middleware/signup-source).
// Only on Perlink's own address: a custom domain is someone else's site.
export default defineNuxtPlugin(() => {
  const customDomain = useState<{ hostname: string } | null>('custom-domain')
  if (customDomain.value) return
  if (document.cookie.split('; ').some(c => c.startsWith(`${SOURCE_COOKIE}=`))) return
  const route = useRouter().currentRoute.value
  const siteName = route.name === 'username' && typeof route.params.username === 'string' ? route.params.username : null
  const source = sourceOf(route.query, document.referrer, location.hostname, siteName)
  document.cookie = `${SOURCE_COOKIE}=${encodeURIComponent(JSON.stringify(source))}; Max-Age=${SOURCE_COOKIE_DAYS * 86400}; Path=/; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`
})
