import type { PlanFeature, PlanId, PlanLimits, Product } from '#shared/plans'

export interface BillingInfo {
  plan: PlanId
  expiresAt: string | null
  /** monthly | annual, for a paid plan */
  period?: string | null
  limits: PlanLimits
  sites: number
  /** Live sites, which the plan's site limit counts (drafts are free) */
  liveSites?: number
  canTrial: boolean
  checkoutEnabled: boolean
  /** Passes (paid once): how each can be paid, and whether the plan already includes it */
  passes?: Partial<Record<Product, { bank: boolean; card: boolean; included: boolean }>>
  /** Ways to pay that are set up */
  paymentMethods?: { card?: boolean; bank: boolean; crypto: boolean }
  /** Cancelled in Creem's portal: ask why, once */
  askCancelReason?: PlanId | null
  /** An approved payment whose "you're upgraded" screen hasn't been shown yet */
  celebrate?: { paymentId: string; plan: PlanId } | null
  /** The card subscription (Creem), to manage or cancel it */
  subscription?: { plan: PlanId; period: string; status: string; renewsAt: string | null; endsAt: string | null; portalUrl: string | null } | null
  payments: { id: string; plan: string; period: string; amount: number; amountUsd?: number | null; method?: string; code: string; status: string; createdAt: string; paidAt: string | null; product?: string | null }[]
}

/** What an upgrade prompt is about: a plan feature, or a limit counted in numbers */
export type UpgradeFeature = PlanFeature | 'posts' | 'analytics'

export interface UpgradeReason {
  feature: UpgradeFeature
  /** Cheapest plan that has it */
  plan: PlanId
}

/** The signed-in user's plan, shared across the dashboard */
export function useBilling() {
  const info = useState<BillingInfo | null>('billing-info', () => null)
  const loading = useState('billing-loading', () => false)

  async function refresh() {
    loading.value = true
    try {
      info.value = await $fetch<BillingInfo>('/api/billing')
    } catch {
      // Signed out or offline: plan-dependent UI stays hidden
    } finally {
      loading.value = false
    }
    return info.value
  }

  async function ensure() {
    return info.value ?? refresh()
  }

  return { info, loading, refresh, ensure }
}

/** The cancel sheet (BillingCancelSheet in the dashboard layout): cancel a card plan, or only say why */
export function useCancelPlan() {
  const request = useState<'cancel' | 'ask' | null>('billing-cancel', () => null)
  return {
    request,
    cancel: () => { request.value = 'cancel' },
    close: () => { request.value = null },
  }
}

/**
 * The upgrade prompt (BillingUpgradeDialog in the dashboard layout). Calls
 * that the plan doesn't cover come back as 402 PLAN_REQUIRED; pass the error
 * to `fromError` and it opens the prompt and returns true.
 */
export function useUpgradePrompt() {
  const reason = useState<UpgradeReason | null>('upgrade-reason', () => null)

  function open(feature: UpgradeFeature, plan: PlanId = 'plus') {
    reason.value = { feature, plan }
  }

  function fromError(error: any) {
    const data = error?.data?.data ?? error?.data
    if (error?.statusCode !== 402 && error?.status !== 402) return false
    // Premium room items: the pack prompt instead
    if (data?.code === 'PACK_REQUIRED' && Array.isArray(data.packs)) {
      usePackPrompt().open(data.packs)
      return true
    }
    // An occasion template: its pack's purchase sheet (BillingTemplatePackDialog)
    if (data?.code === 'TEMPLATE_PACK_REQUIRED' && data.pack) {
      useTemplatePackPrompt().open(data.pack)
      return true
    }
    if (data?.code !== 'PLAN_REQUIRED') return false
    reason.value = { feature: data.feature, plan: data.plan }
    return true
  }

  return { reason, open, fromError, close: () => { reason.value = null } }
}
