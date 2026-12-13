import type { BillingPlan } from './api'

/** Display copy for the two paid plans. Amounts match the API's paise values. */
export const membershipPlans: BillingPlan[] = [
  {
    id: 'scholar_monthly',
    label: 'Scholar',
    cadence: 'per month',
    tier: 'Scholar',
    amountPaise: 19900,
    periodDays: 30,
    currency: 'INR',
  },
  {
    id: 'patron_yearly',
    label: 'Patron',
    cadence: 'per year',
    tier: 'Patron',
    amountPaise: 199900,
    periodDays: 365,
    currency: 'INR',
  },
]

export function formatRupees(paise: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(paise / 100)
}
