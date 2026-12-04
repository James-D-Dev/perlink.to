import type { H3Event } from 'h3'
import { getSetting, setSetting } from './appSettings'
import { creemApi, wantedProducts } from './creem'
import type { PromoOccasion, PublicPromo } from '#shared/promo'

// The seasonal sale (Superadmin → Settings): a Creem discount code made for
// it, off the first payment of every plan, room pack and the Wedding Pass,
// applied by itself at checkout until its last day. Kept in app_settings
// ("promo") as JSON.

interface Promo extends PublicPromo {
  code: string
  discountId: string
}

/** The last moment of a day in Vietnam (UTC+7) */
const endOf = (day: string) => new Date(`${day}T23:59:59+07:00`)

async function readPromo(event: H3Event): Promise<Promo | null> {
  const raw = await getSetting(event, 'promo')
  if (!raw) return null
  try {
    return JSON.parse(raw) as Promo
  } catch {
    return null
  }
}

/** The sale on now, or null */
export async function activePromo(event: H3Event): Promise<Promo | null> {
  const promo = await readPromo(event)
  return promo && endOf(promo.endsOn).getTime() > Date.now() ? promo : null
}

export const publicPromo = (p: Promo | null): PublicPromo | null => (p ? { occasion: p.occasion, percent: p.percent, endsOn: p.endsOn } : null)

/** The superadmin's view: the sale (also one that has ended) */
export const storedPromo = readPromo

/** Starts a sale: makes its Creem discount code (the old one is removed) */
export async function startPromo(event: H3Event, input: { occasion: PromoOccasion; percent: number; endsOn: string }) {
  await stopPromo(event)
  const year = input.endsOn.slice(0, 4)
  const code = `${input.occasion.toUpperCase()}${year}${input.percent}`
  const siteUrl = useRuntimeConfig(event).public.siteUrl
  const discount = await creemApi<{ id: string; code?: string }>(event, '/v1/discounts', {
    method: 'POST',
    body: {
      name: `Perlink ${input.occasion} ${year}: ${input.percent}% off`,
      code,
      type: 'percentage',
      percentage: input.percent,
      duration: 'once',
      expiry_date: endOf(input.endsOn).toISOString(),
      applies_to_product_external_ids: wantedProducts(siteUrl).map(p => p.external_id),
    },
  })
  const promo: Promo = { ...input, code: discount.code || code, discountId: discount.id }
  await setSetting(event, 'promo', JSON.stringify(promo))
  return promo
}

/** Ends the sale now and removes its code from Creem */
export async function stopPromo(event: H3Event) {
  const promo = await readPromo(event)
  if (!promo) return
  await setSetting(event, 'promo', '')
  if (promo.discountId) {
    await creemApi(event, `/v1/discounts/${encodeURIComponent(promo.discountId)}/delete`, { method: 'DELETE' })
      .catch(error => console.error('[promo] could not remove the Creem code:', error?.message))
  }
}
