import { prisma } from '../db.js'
import { planByPrisma } from './plans.js'

/**
 * Marks an order paid and grants the matching entitlement. Safe to call twice
 * for the same payment (client verification plus the webhook).
 */
export async function activateSubscription(subscriptionId: string, paymentId: string) {
  return prisma.$transaction(async (tx) => {
    const subscription = await tx.subscription.findUnique({ where: { id: subscriptionId } })
    if (!subscription) return null
    if (subscription.status === 'ACTIVE' && subscription.providerPaymentId === paymentId) {
      return subscription
    }

    const plan = planByPrisma[subscription.plan]
    if (!plan) return null

    const now = new Date()
    const base =
      subscription.currentPeriodEnd && subscription.currentPeriodEnd.getTime() > now.getTime()
        ? subscription.currentPeriodEnd
        : now
    const currentPeriodEnd = new Date(base.getTime() + plan.periodDays * 24 * 60 * 60 * 1000)

    const updated = await tx.subscription.update({
      where: { id: subscription.id },
      data: {
        status: 'ACTIVE',
        providerPaymentId: paymentId,
        currentPeriodEnd,
      },
    })

    await tx.entitlement.upsert({
      where: { userId_tier: { userId: subscription.userId, tier: plan.tier } },
      update: { expiresAt: currentPeriodEnd, source: 'razorpay' },
      create: {
        userId: subscription.userId,
        tier: plan.tier,
        expiresAt: currentPeriodEnd,
        source: 'razorpay',
      },
    })

    return updated
  })
}
