import type { TemplatePackId } from '#shared/templatePacks'

export interface TemplatePackState {
  signedIn: boolean
  /** Signed up before template packs: every template stays free */
  earlyAccount: boolean
  /** Every pack (an early account, or a paid plan) */
  all: boolean
  card: boolean
  bank: boolean
  packs: { id: TemplatePackId; owned: boolean }[]
}

/** The account's template packs (shared/templatePacks), shared across the dashboard */
export function useTemplatePacks() {
  const state = useState<TemplatePackState | null>('template-packs', () => null)
  const opening = useState('template-pack-opening', () => false)

  async function refresh() {
    try {
      state.value = await $fetch<TemplatePackState>('/api/template-packs')
    } catch {}
    return state.value
  }
  const ensure = () => state.value ?? refresh()
  const owns = (pack: TemplatePackId) => !!state.value?.packs.find(p => p.id === pack)?.owned

  /** Creem's checkout for a pack; comes back to this page */
  async function payByCard(pack: TemplatePackId) {
    opening.value = true
    try {
      const res = await $fetch<{ url?: string; owned?: boolean }>('/api/template-packs/checkout', {
        method: 'POST',
        body: { pack, back: useRoute().fullPath.split('?')[0] },
      })
      if (res.url) {
        useAnalytics().track('begin_checkout', { item_category: 'template_pack', item_name: pack })
        window.location.href = res.url
        return
      }
      if (res.owned) await refresh()
    } catch (error: any) {
      useToast().add({ title: useNuxtApp().$i18n.t('dashboard.billing.checkout.failed'), description: error?.data?.statusMessage, color: 'error' })
    }
    opening.value = false
  }

  return { state, opening, refresh, ensure, owns, payByCard }
}

/** A site made from an occasion template that needs its pack to publish (402 TEMPLATE_PACK_REQUIRED) */
export function useTemplatePackPrompt() {
  const pack = useState<TemplatePackId | null>('template-pack-prompt', () => null)
  return { pack, open: (value: TemplatePackId) => { pack.value = value }, close: () => { pack.value = null } }
}
