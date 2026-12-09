import { SOCIAL_PROVIDERS, type SocialLink } from '~/types/bio'

/**
 * Where a social icon goes. Email and phone are typed as plain addresses and
 * numbers (as their placeholders ask), so they become mailto: and tel: links;
 * usernames get their network's address; anything else without a scheme is
 * taken as a web address. Without this, "you@mail.com" opened
 * perlink.to/you@mail.com.
 */
export function socialHref(social: Pick<SocialLink, 'provider' | 'url'>): string {
  const value = (social.url ?? '').trim()
  if (!value) return ''
  if (/^(https?:|mailto:|tel:|sms:)/i.test(value)) return value
  if (social.provider === 'email') return `mailto:${value}`
  if (social.provider === 'phone') return `tel:${value.replace(/[^\d+]/g, '')}`
  const provider = SOCIAL_PROVIDERS.find(p => p.key === social.provider)
  if (provider?.prefix) return provider.prefix + value.replace(/^@/, '')
  return `https://${value.replace(/^\/+/, '')}`
}
