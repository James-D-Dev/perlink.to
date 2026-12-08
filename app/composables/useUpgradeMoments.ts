import { PLAN_ORDER, TRIAL_PLAN, type PlanId } from '#shared/plans'

/**
 * The one free trial, started in one click: Creem's checkout, where the card
 * is saved and nothing is charged today. `from` says which moment led here.
 */
export function useTrialCheckout() {
  const starting = useState('trial-starting', () => false)
  const { t } = useI18n()

  async function start(from: string, feature?: string) {
    if (starting.value) return
    starting.value = true
    try {
      const { url } = await $fetch<{ url: string }>('/api/billing/trial', { method: 'POST' })
      useAnalytics().track('trial_checkout', { from, feature })
      await navigateTo(url, { external: true })
    } catch (error: any) {
      useToast().add({ title: t('dashboard.billing.trial.failed'), description: error?.data?.statusMessage, color: 'error' })
      starting.value = false
    }
  }

  return { starting, start }
}

/** Whether the trial is on offer and its plan has a feature that needs `plan` */
export function trialCoversPlan(canTrial: boolean | undefined, plan: PlanId) {
  return !!canTrial && PLAN_ORDER.indexOf(TRIAL_PLAN) >= PLAN_ORDER.indexOf(plan)
}

// Upgrade moments are shown once (or until dismissed): remembered in this
// browser, per account, so they never come back as nags
const momentKey = (key: string) => `perlink:moment:${useUserSession().user.value?.id ?? 'anon'}:${key}`

export function momentSeen(key: string) {
  if (!import.meta.client) return true
  try {
    return localStorage.getItem(momentKey(key)) === '1'
  } catch {
    return true
  }
}

export function markMomentSeen(key: string) {
  if (!import.meta.client) return
  try {
    localStorage.setItem(momentKey(key), '1')
  } catch {}
}

/**
 * "You're live!": shown once, after the account's first site goes live
 * (SitePublishedSheet in the dashboard layout and the room editor)
 */
export function useFirstPublish() {
  const username = useState<string | null>('first-publish', () => null)

  /**
   * Call after a site that wasn't live is published. Returns true when the
   * sheet opens, so the caller can skip its own toast.
   */
  async function offer(site: string) {
    if (momentSeen('first-publish')) return false
    const info = await useBilling().refresh()
    // Only the first live site: older accounts publishing another one don't see it
    if (!info || (info.liveSites ?? info.sites) > 1) {
      markMomentSeen('first-publish')
      return false
    }
    markMomentSeen('first-publish')
    username.value = site
    useAnalytics().track('upgrade_moment', { moment: 'first_publish', plan: info.plan })
    return true
  }

  return { username, offer, close: () => { username.value = null } }
}
