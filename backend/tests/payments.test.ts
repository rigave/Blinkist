import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import { test } from 'node:test'
import { planByPrisma, plans, publicPlans, tierRank } from '../src/payments/plans.js'
import {
  paymentSignature,
  verifyPaymentSignature,
  verifyWebhookSignature,
} from '../src/payments/signatures.js'

test('plans expose the two checkout tiers without leaking internals', () => {
  assert.equal(plans.scholar_monthly.amountPaise, 19900)
  assert.equal(plans.patron_yearly.amountPaise, 199900)
  assert.deepEqual(
    publicPlans().map((plan) => plan.tier),
    ['Scholar', 'Patron'],
  )
  assert.equal(planByPrisma.SCHOLAR_YEARLY?.id, 'scholar_monthly')
  assert.ok(tierRank.PATRON > tierRank.SCHOLAR)
})

test('payment signatures verify only the matching order and payment', () => {
  const secret = 'rzp_test_secret'
  const signature = paymentSignature('order_1', 'pay_1', secret)

  assert.equal(verifyPaymentSignature('order_1', 'pay_1', signature, secret), true)
  assert.equal(verifyPaymentSignature('order_2', 'pay_1', signature, secret), false)
  assert.equal(verifyPaymentSignature('order_1', 'pay_1', signature, 'wrong'), false)
  assert.equal(verifyPaymentSignature('order_1', 'pay_1', 'short', secret), false)
})

test('webhook signatures cover the exact request bytes', () => {
  const secret = 'whsec_test'
  const body = Buffer.from(JSON.stringify({ event: 'payment.captured' }))
  const signature = crypto.createHmac('sha256', secret).update(body).digest('hex')

  assert.equal(verifyWebhookSignature(body, signature, secret), true)
  assert.equal(verifyWebhookSignature(Buffer.from('{"event":"payment.failed"}'), signature, secret), false)
  assert.equal(verifyWebhookSignature(body, signature, 'other-secret'), false)
})
