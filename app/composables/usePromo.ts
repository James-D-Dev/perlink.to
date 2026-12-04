import type { PromoOccasion, PublicPromo } from '#shared/promo'
import { LANGUAGE_INFO, toAppLanguage } from '#shared/language'

const EMOJI: Record<PromoOccasion, string> = { christmas: '🎄', newyear: '🎆', tet: '🧧', valentine: '💝', sale: '🎉' }

/** The seasonal sale on now (Superadmin → Settings), looked up once */
export function usePromo() {
  const promo = useState<PublicPromo | null | undefined>('promo', () => undefined)
  const { t, locale } = useI18n()
  if (import.meta.client && promo.value === undefined) {
    promo.value = null
    $fetch<{ promo: PublicPromo | null }>('/api/promo').then((res) => { promo.value = res.promo }).catch(() => {})
  }
  const lastDay = computed(() => {
    if (!promo.value) return ''
    const lang = toAppLanguage(locale.value)
    const [y, m, d] = promo.value.endsOn.split('-').map(Number)
    return new Date(Date.UTC(y!, m! - 1, d!)).toLocaleDateString(lang === 'en' ? 'en-GB' : LANGUAGE_INFO[lang].intl, { day: 'numeric', month: 'long', timeZone: 'UTC' })
  })
  const view = computed(() => promo.value
    ? {
        emoji: EMOJI[promo.value.occasion],
        title: t(`dashboard.promo.title.${promo.value.occasion}`),
        text: t('dashboard.promo.text', { percent: promo.value.percent, date: lastDay.value }),
        short: t('dashboard.promo.short', { percent: promo.value.percent, date: lastDay.value }),
      }
    : null)
  return { promo, view }
}
