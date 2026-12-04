// The seasonal sale: a percentage off the first payment, for a season, with
// a Creem discount code applied at checkout (server/utils/promo)

export const PROMO_OCCASIONS = ['christmas', 'newyear', 'tet', 'valentine', 'sale'] as const
export type PromoOccasion = typeof PROMO_OCCASIONS[number]

/** What the app shows: the season, how much off and the last day (YYYY-MM-DD, Vietnam time) */
export interface PublicPromo {
  occasion: PromoOccasion
  percent: number
  endsOn: string
}
