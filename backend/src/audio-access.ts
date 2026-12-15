import type { AccessTier } from '@prisma/client'
import { tierRank } from './payments/plans.js'

export type ChapterGate = {
  isPreview: boolean
  bookAccess: AccessTier
  userTier: AccessTier
  isStaff: boolean
}

/**
 * Single source of truth for "may this listener hear this chapter?".
 * Previews and the open shelf need no membership; the rest is ranked by tier.
 */
export function canPlayChapter({ isPreview, bookAccess, userTier, isStaff }: ChapterGate) {
  if (isStaff) return true
  if (isPreview) return true
  if (bookAccess === 'OPEN') return true
  return tierRank[userTier] >= tierRank[bookAccess]
}

export function requiredTierLabel(bookAccess: AccessTier) {
  return bookAccess === 'PATRON' ? 'Patron plan' : 'Scholar plan'
}

/** Highest unexpired entitlement, or OPEN when the listener has none. */
export function topTier(
  rows: { tier: AccessTier; expiresAt: Date | null }[],
  now = new Date(),
): AccessTier {
  let best: AccessTier = 'OPEN'
  for (const row of rows) {
    if (row.expiresAt && row.expiresAt.getTime() <= now.getTime()) continue
    if (tierRank[row.tier] > tierRank[best]) best = row.tier
  }
  return best
}
