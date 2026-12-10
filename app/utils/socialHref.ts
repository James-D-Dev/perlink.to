import { SOCIAL_PROVIDERS, type SocialLink } from '~/types/bio'

/**
 * Where a social icon goes. Email and phone are typed as plain addresses and
 * numbers (as their placeholders ask), so they become mailto: and tel: links;
 * usernames get their network's address; anything else without a scheme is
 * taken as a web address. Without this, "you@mail.com" opened
 * perlink.to/you@mail.com.
 *
 * Every result starts with https:, mailto:, tel: or sms:, so a typed
 * "javascript:" or "data:" link can never run.
 */
export function socialHref(social: Pick<SocialLink, 'provider' | 'url'>): string {
  const value = (social.url ?? '').trim()
  if (!value) return ''
  if (/^(https?:|mailto:|tel:|sms:)/i.test(value)) return value
  if (social.provider === 'email') return `mailto:${value}`
  if (social.provider === 'phone') return `tel:${value.replace(/[^\d+]/g, '')}`
  // A link typed without https:// ("line.me/ti/p/~me", "t.me/shop"): a
  // username never has a slash, so this doesn't catch "john.doe"
  if (/^[\w-]+(\.[\w-]+)+\//.test(value)) return `https://${value}`
  const id = value.replace(/^@/, '')
  // Chat apps whose IDs open the app with their own kind of link
  if (social.provider === 'line') {
    // "~id" is a person's LINE ID; "@id" (or a bare ID) an official account,
    // which is what a shop has
    if (value.startsWith('~')) return `https://line.me/ti/p/~${encodeURIComponent(value.slice(1))}`
    return `https://line.me/R/ti/p/@${encodeURIComponent(id)}`
  }
  if (social.provider === 'kakaotalk') {
    // A Kakao channel's ID starts with an underscore (pf.kakao.com/_xAbCd);
    // /chat opens the chat with it in KakaoTalk
    return `https://pf.kakao.com/_${encodeURIComponent(id.replace(/^_/, ''))}/chat`
  }
  const provider = SOCIAL_PROVIDERS.find(p => p.key === social.provider)
  if (provider?.prefix) return provider.prefix + encodeURI(id)
  return `https://${value.replace(/^\/+/, '')}`
}
