import type { AccessTier, Subscription } from '@prisma/client'
import { Router } from 'express'
import { prisma } from '../db.js'
import { env } from '../env.js'
import { asyncHandler, HttpError, parseBody } from '../http.js'
import { requireAuth } from '../middleware/auth.js'
import { checkoutLimiter } from '../middleware/rate-limit.js'
import { planByPrisma, plans, publicPlans, tierRank } from '../payments/plans.js'
import { createRazorpayOrder, razorpayConfigured } from '../payments/razorpay.js'
import { verifyPaymentSignature, verifyWebhookSignature } from '../payments/signatures.js'
import { activateSubscription } from '../payments/subscriptions.js'
import { billingPlanSchema, billingVerifySchema } from '../schemas.js'

export const billingRoutes = Router()

const tierLabel: Record<AccessTier, string> = {
  OPEN: 'Open shelf',
  SCHOLAR: 'Scholar',
  PATRON: 'Patron',
}

type RazorpayWebhook = {
  event?: string
  payload?: {
    payment?: { entity?: { id?: string; order_id?: string } }
    order?: { entity?: { id?: string } }
  }
}

function subscriptionRow(subscription: Subscription) {
  const plan = planByPrisma[subscription.plan]
  return {
    id: subscription.id,
    planId: plan?.id ?? null,
    plan: plan?.label ?? subscription.plan,
    status: subscription.status,
    amountPaise: subscription.amountPaise,
    currency: subscription.currency,
    currentPeriodEnd: subscription.currentPeriodEnd?.toISOString() ?? null,
    createdAt: subscription.createdAt.toISOString(),
  }
}

async function summaryFor(userId: string) {
  const now = new Date()
  const [subscriptions, entitlements] = await Promise.all([
    prisma.subscription.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 10 }),
    prisma.entitlement.findMany({ where: { userId } }),
  ])

  const activeEntitlements = entitlements
    .filter((entry) => !entry.expiresAt || entry.expiresAt.getTime() > now.getTime())
    .sort((a, b) => tierRank[b.tier] - tierRank[a.tier])

  const current = subscriptions.find(
    (entry) =>
      entry.status === 'ACTIVE' &&
      (!entry.currentPeriodEnd || entry.currentPeriodEnd.getTime() > now.getTime()),
  )

  const top = activeEntitlements[0]

  return {
    configured: razorpayConfigured(),
    tier: top?.tier ?? 'OPEN',
    plan: top ? tierLabel[top.tier] : tierLabel.OPEN,
    expiresAt: top?.expiresAt?.toISOString() ?? null,
    current: current ? subscriptionRow(current) : null,
    payments: subscriptions.map(subscriptionRow),
    plans: publicPlans(),
    currency: 'INR',
  }
}

billingRoutes.get('/plans', (_req, res) => {
  res.json({ plans: publicPlans(), configured: razorpayConfigured(), currency: 'INR' })
})

billingRoutes.get(
  '/summary',
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json(await summaryFor(req.user!.id))
  }),
)

billingRoutes.post(
  '/orders',
  requireAuth,
  checkoutLimiter,
  asyncHandler(async (req, res) => {
    const body = parseBody(billingPlanSchema, req.body)
    const plan = plans[body.plan]
    const receipt = `shruti_${req.user!.id.slice(0, 10)}_${Date.now().toString(36)}`

    const order = await createRazorpayOrder({
      amountPaise: plan.amountPaise,
      receipt,
      notes: { userId: req.user!.id, plan: plan.id },
    })

    await prisma.subscription.create({
      data: {
        userId: req.user!.id,
        plan: plan.prismaPlan,
        status: 'PENDING',
        providerOrderId: order.id,
        amountPaise: order.amount,
        currency: order.currency,
      },
    })

    res.status(201).json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: env.RAZORPAY_KEY_ID,
      plan: {
        id: plan.id,
        label: plan.label,
        amountPaise: plan.amountPaise,
        periodDays: plan.periodDays,
      },
    })
  }),
)

billingRoutes.post(
  '/verify',
  requireAuth,
  asyncHandler(async (req, res) => {
    if (!razorpayConfigured()) {
      throw new HttpError(503, 'Checkout is not configured yet.')
    }

    const body = parseBody(billingVerifySchema, req.body)
    const subscription = await prisma.subscription.findFirst({
      where: { providerOrderId: body.orderId, userId: req.user!.id },
    })
    if (!subscription) throw new HttpError(404, 'That checkout could not be found.')

    const valid = verifyPaymentSignature(
      body.orderId,
      body.paymentId,
      body.signature,
      env.RAZORPAY_KEY_SECRET,
    )
    if (!valid) throw new HttpError(400, 'That payment could not be verified.')

    const updated = await activateSubscription(subscription.id, body.paymentId)
    if (!updated) throw new HttpError(500, 'The payment was verified but the plan could not be saved.')

    res.json(await summaryFor(req.user!.id))
  }),
)

billingRoutes.post(
  '/webhook',
  asyncHandler(async (req, res) => {
    if (!env.RAZORPAY_WEBHOOK_SECRET) {
      throw new HttpError(503, 'The Razorpay webhook is not configured.')
    }

    const signature = req.headers['x-razorpay-signature']
    if (
      !req.rawBody ||
      typeof signature !== 'string' ||
      !verifyWebhookSignature(req.rawBody, signature, env.RAZORPAY_WEBHOOK_SECRET)
    ) {
      throw new HttpError(400, 'Invalid webhook signature.')
    }

    const event = req.body as RazorpayWebhook
    const payment = event.payload?.payment?.entity
    const order = event.payload?.order?.entity
    const orderId = payment?.order_id ?? order?.id
    const paymentId = payment?.id ?? (orderId ? `order-${orderId}` : undefined)

    if (orderId && paymentId) {
      const subscription = await prisma.subscription.findUnique({
        where: { providerOrderId: orderId },
      })

      if (subscription) {
        if (event.event === 'payment.captured' || event.event === 'order.paid') {
          await activateSubscription(subscription.id, paymentId)
        } else if (event.event === 'payment.failed') {
          await prisma.subscription.updateMany({
            where: { id: subscription.id, status: 'PENDING' },
            data: { status: 'FAILED' },
          })
        } else if (event.event === 'payment.refunded') {
          await prisma.subscription.updateMany({
            where: { id: subscription.id },
            data: { status: 'REFUNDED' },
          })
          const plan = planByPrisma[subscription.plan]
          if (plan) {
            await prisma.entitlement.updateMany({
              where: { userId: subscription.userId, tier: plan.tier },
              data: { expiresAt: new Date() },
            })
          }
        }
      }
    }

    res.json({ received: true })
  }),
)
