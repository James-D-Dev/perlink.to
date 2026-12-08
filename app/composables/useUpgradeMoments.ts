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
 * After the account's first site goes live, once: SitePublishedSheet (in the
 * dashboard layout and the room editor). Where the share sheet opens on
 * publishing, this waits for it to close and only shows on the free plan
 * (what's next); elsewhere it's the "You're live!" card itself.
 */
export function useFirstPublish() {
  const username = useState<string | null>('first-publish', () => null)
  /** Shown after the share sheet: the link is already there, only what's next */
  const afterShare = useState('first-publish-after-share', () => false)
  const pending = useState<string | null>('first-publish-pending', () => null)

  /**
   * Call after a site that wasn't live is published. Returns true when the
   * card opens now, so the caller can skip its own toast.
   */
  async function offer(site: string, options: { afterShare?: boolean } = {}) {
    if (momentSeen('first-publish')) return false
    const info = await useBilling().refresh()
    if (!info) return false
    markMomentSeen('first-publish')
    // Only the first live site: older accounts publishing another one don't see it
    if ((info.liveSites ?? info.sites) > 1) return false
    if (options.afterShare) {
      // Paid plans have it all: the share sheet is enough
      if (info.plan !== 'free') return false
      pending.value = site
      return false
    }
    afterShare.value = false
    username.value = site
    useAnalytics().track('upgrade_moment', { moment: 'first_publish', plan: info.plan })
    return true
  }

  /** The share sheet closed: show the card that was waiting for it */
  function release() {
    if (!pending.value) return
    afterShare.value = true
    username.value = pending.value
    pending.value = null
    useAnalytics().track('upgrade_moment', { moment: 'first_publish', plan: 'free', after: 'share' })
  }

  return { username, afterShare, offer, release, close: () => { username.value = null } }
}
