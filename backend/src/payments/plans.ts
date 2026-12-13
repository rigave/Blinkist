import type { AccessTier, SubscriptionPlan } from '@prisma/client'

export type PlanId = 'scholar_monthly' | 'patron_yearly'

export type PlanDefinition = {
  id: PlanId
  label: 'Scholar' | 'Patron'
  cadence: string
  tier: AccessTier
  prismaPlan: SubscriptionPlan
  amountPaise: number
  periodDays: number
}

export const plans: Record<PlanId, PlanDefinition> = {
  scholar_monthly: {
    id: 'scholar_monthly',
    label: 'Scholar',
    cadence: 'per month',
    tier: 'SCHOLAR',
    prismaPlan: 'SCHOLAR_MONTHLY',
    amountPaise: 19900,
    periodDays: 30,
  },
  patron_yearly: {
    id: 'patron_yearly',
    label: 'Patron',
    cadence: 'per year',
    tier: 'PATRON',
    prismaPlan: 'PATRON_YEARLY',
    amountPaise: 199900,
    periodDays: 365,
  },
}

export const planByPrisma: Record<SubscriptionPlan, PlanDefinition | undefined> = {
  SCHOLAR_MONTHLY: plans.scholar_monthly,
  SCHOLAR_YEARLY: plans.scholar_monthly,
  PATRON_YEARLY: plans.patron_yearly,
}

export const tierRank: Record<AccessTier, number> = {
  OPEN: 0,
  SCHOLAR: 1,
  PATRON: 2,
}

export function publicPlans() {
  return Object.values(plans).map(({ id, label, cadence, tier, amountPaise, periodDays }) => ({
    id,
    label,
    cadence,
    tier: tier === 'PATRON' ? 'Patron' : 'Scholar',
    amountPaise,
    periodDays,
    currency: 'INR',
  }))
}
