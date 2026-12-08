import type { SelectItem } from '@nuxt/ui'
import { BRANDING_FOR_ALL, PLAN_LIMITS, PLAN_PRICES_USD, type PlanId } from '#shared/plans'
import { PLANS_WITH_ALL_PACKS } from '#shared/roomPacks'

export interface Plan {
  id: PlanId
  name: string
  /** USD a month / a year (shared/plans PLAN_PRICES_USD) */
  price: number
  priceAnnual: number
  description: string
  features: string[]
  popular?: boolean
}

// Built from shared/plans (prices, limits) so it can't drift from what's sold
const NAMES: Record<PlanId, string> = { free: 'Free', starter: 'Starter', plus: 'Plus', max: 'Max' }
const DESCRIPTIONS: Record<PlanId, string> = {
  free: 'One live site',
  starter: 'For individuals',
  plus: 'For small businesses',
  max: 'For agencies and growing businesses',
}

function featuresOf(id: PlanId): string[] {
  const l = PLAN_LIMITS[id]
  const list = [
    `${l.sites} live site${l.sites === 1 ? '' : 's'}, unlimited drafts`,
    'A 3D world for every site',
    `${l.analyticsDays >= 365 ? `${Math.round(l.analyticsDays / 365)} year${l.analyticsDays >= 730 ? 's' : ''}` : `${l.analyticsDays}-day`} analytics`,
    l.posts === Infinity ? 'Unlimited blog posts' : `${l.posts} blog posts`,
  ]
  if (l.proThemes) list.push('Pro themes')
  if (l.protect) list.push('Password and opening time')
  if (l.tracking) list.push('Facebook / TikTok pixels, Google Analytics')
  if (l.orders) list.push('Order statuses')
  if (l.cleanVideo) list.push('Room videos without watermark')
  if (l.guestTracking) list.push('Who opened their invitation')
  if (l.domains) list.push(`${l.domains} custom domain${l.domains === 1 ? '' : 's'}`)
  if (l.removeBranding && !BRANDING_FOR_ALL) list.push('No "Made with Perlink" badge')
  if (PLANS_WITH_ALL_PACKS.has(id)) list.push('Every 3D room pack', 'Priority support')
  return list
}

function plan(id: PlanId): Plan {
  return {
    id,
    name: NAMES[id],
    price: id === 'free' ? 0 : PLAN_PRICES_USD[id].monthly,
    priceAnnual: id === 'free' ? 0 : PLAN_PRICES_USD[id].annual,
    description: DESCRIPTIONS[id],
    features: featuresOf(id),
    ...(id === 'plus' ? { popular: true } : {}),
  }
}

export const PLANS: Record<PlanId, Plan> = {
  free: plan('free'),
  starter: plan('starter'),
  plus: plan('plus'),
  max: plan('max'),
}

export const PLAN_OPTIONS: SelectItem[] = [
  { label: PLANS.free.name, value: PLANS.free.id },
  { label: PLANS.starter.name, value: PLANS.starter.id },
  { label: PLANS.plus.name, value: PLANS.plus.id },
  { label: PLANS.max.name, value: PLANS.max.id },
]

export const PLAN_OPTIONS_WITH_ALL: SelectItem[] = [
  { label: 'All', value: null as unknown as string },
  ...PLAN_OPTIONS,
]

export type { PlanId }

export function usePlans() {
  return {
    plans: PLANS,
    planOptions: PLAN_OPTIONS,
    planOptionsWithAll: PLAN_OPTIONS_WITH_ALL,
    getPlan: (id: string) => PLANS[id as PlanId] || PLANS.free,
    getPlanColor: (planId: string | null): 'neutral' | 'primary' | 'secondary' | 'warning' => {
      const colors: Record<PlanId, 'neutral' | 'primary' | 'secondary' | 'warning'> = {
        free: 'neutral',
        starter: 'primary',
        plus: 'secondary',
        max: 'warning',
      }
      return colors[(planId || 'free') as PlanId] || 'neutral'
    },
  }
}
