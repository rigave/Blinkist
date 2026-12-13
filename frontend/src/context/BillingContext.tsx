import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from 'react'
import {
  api,
  apiEnabled,
  ApiError,
  type BillingPlan,
  type BillingSummary,
  type BillingTier,
} from '../lib/api'
import { membershipPlans } from '../lib/plans'
import { CheckoutCancelledError, openRazorpayCheckout } from '../lib/razorpay'
import { useAuth } from './AuthContext'

type BillingContextValue = {
  summary: BillingSummary
  loading: boolean
  pendingPlan: BillingPlan['id'] | null
  error: string
  configured: boolean
  refresh: () => Promise<void>
  startCheckout: (plan: BillingPlan['id']) => Promise<void>
  clearError: () => void
  canAccess: (access?: 'Open' | 'Scholar' | 'Patron') => boolean
}

const tierRank: Record<BillingTier, number> = { OPEN: 0, SCHOLAR: 1, PATRON: 2 }
const accessRank = { Open: 0, Scholar: 1, Patron: 2 } as const

export const openShelfSummary: BillingSummary = {
  configured: false,
  tier: 'OPEN',
  plan: 'Open shelf',
  expiresAt: null,
  current: null,
  payments: [],
  plans: membershipPlans,
  currency: 'INR',
}

const BillingContext = createContext<BillingContextValue | null>(null)

export function BillingProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [summary, setSummary] = useState<BillingSummary>(openShelfSummary)
  const [loading, setLoading] = useState(false)
  const [pendingPlan, setPendingPlan] = useState<BillingPlan['id'] | null>(null)
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    if (!apiEnabled || !user) {
      setSummary(openShelfSummary)
      return
    }
    setLoading(true)
    try {
      const next = await api.billing.summary()
      setSummary(next)
    } catch (caught) {
      if (caught instanceof ApiError && caught.status !== 401) {
        setError(caught.message)
      }
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    let active = true
    if (!apiEnabled || !user) {
      setSummary(openShelfSummary)
      return () => {
        active = false
      }
    }

    setLoading(true)
    api.billing
      .summary()
      .then((next) => {
        if (active) setSummary(next)
      })
      .catch((caught) => {
        if (!active) return
        if (caught instanceof ApiError && caught.status !== 401) setError(caught.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [user])

  const startCheckout = async (plan: BillingPlan['id']) => {
    if (!user) throw new ApiError(401, 'Sign in before choosing a plan.')
    if (!apiEnabled) throw new ApiError(0, 'Connect the Shruti API to turn on checkout.')
    if (!summary.configured) {
      throw new ApiError(503, 'Checkout is not configured yet. Add the Razorpay keys to enable it.')
    }

    setError('')
    setPendingPlan(plan)
    try {
      const order = await api.billing.createOrder(plan)
      const payment = await openRazorpayCheckout(order, user.email)
      const next = await api.billing.verify({
        orderId: payment.razorpay_order_id,
        paymentId: payment.razorpay_payment_id,
        signature: payment.razorpay_signature,
      })
      setSummary(next)
    } catch (caught) {
      if (!(caught instanceof CheckoutCancelledError)) {
        const message =
          caught instanceof ApiError
            ? caught.message
            : caught instanceof Error
              ? caught.message
              : 'Checkout could not finish.'
        setError(message)
        throw caught
      }
    } finally {
      setPendingPlan(null)
    }
  }

  const canAccess = (access?: 'Open' | 'Scholar' | 'Patron') => {
    const required = accessRank[access ?? 'Open']
    return tierRank[summary.tier] >= required
  }

  return (
    <BillingContext.Provider
      value={{
        summary,
        loading,
        pendingPlan,
        error,
        configured: apiEnabled && summary.configured,
        refresh,
        startCheckout,
        clearError: () => setError(''),
        canAccess,
      }}
    >
      {children}
    </BillingContext.Provider>
  )
}

export function useBilling() {
  const context = useContext(BillingContext)
  if (!context) throw new Error('useBilling must be used inside BillingProvider')
  return context
}
