/** Why someone cancels their plan (the cancel form; feedback rows keep these ids) */
export const CANCEL_REASONS = ['price', 'notNeeded', 'missing', 'hard', 'bugs', 'shortTerm', 'other', 'switching'] as const
export type CancelReason = typeof CANCEL_REASONS[number]
