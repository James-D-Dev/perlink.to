/** Why someone cancels their plan (the cancel form; feedback rows keep these ids) */
export const CANCEL_REASONS = ['price', 'notNeeded', 'missing', 'hard', 'bugs', 'shortTerm', 'other', 'switching'] as const
export type CancelReason = typeof CANCEL_REASONS[number]

/**
 * What the cancel sheet offers before it cancels: a cheaper plan, the free
 * plan (their sites stay), a word with the team about a missing feature, or
 * help with what went wrong
 */
export const SAVE_OFFERS = ['starter', 'free', 'feature', 'help'] as const
export type SaveOffer = typeof SAVE_OFFERS[number]

/** How the cancel sheet ended (kept in cancel_feedback) */
export const CANCEL_OUTCOMES = ['cancelled', 'switched', 'kept', 'asked', 'skipped'] as const
export type CancelOutcome = typeof CANCEL_OUTCOMES[number]

/**
 * The one offer that fits the reasons picked, or null to go straight to
 * cancelling. Price comes first because a cheaper plan is the only offer that
 * keeps a paying customer; Starter only makes sense below Plus or Max.
 */
export function saveOfferFor(reasons: readonly CancelReason[], plan: string | null | undefined): SaveOffer | null {
  if (reasons.includes('price') && (plan === 'plus' || plan === 'max')) return 'starter'
  if (reasons.includes('missing')) return 'feature'
  if (reasons.includes('hard') || reasons.includes('bugs')) return 'help'
  if (reasons.includes('price') || reasons.includes('shortTerm') || reasons.includes('notNeeded')) return 'free'
  return null
}
