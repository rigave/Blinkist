import { env } from '../env.js'
import { HttpError } from '../http.js'

export function razorpayConfigured() {
  return Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET)
}

type RazorpayOrder = {
  id: string
  amount: number
  currency: string
  receipt?: string
}

export async function createRazorpayOrder(input: {
  amountPaise: number
  receipt: string
  notes: Record<string, string>
}): Promise<RazorpayOrder> {
  if (!razorpayConfigured()) {
    throw new HttpError(503, 'Checkout is not configured yet. Add the Razorpay keys to enable it.')
  }

  const auth = Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString('base64')

  let response: Response
  try {
    response = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: input.amountPaise,
        currency: 'INR',
        receipt: input.receipt,
        notes: input.notes,
      }),
    })
  } catch {
    throw new HttpError(502, 'Could not reach Razorpay. Try again in a moment.')
  }

  if (!response.ok) {
    const detail = await response.text().catch(() => '')
    console.error('Razorpay order failed', response.status, detail)
    throw new HttpError(502, 'Razorpay rejected the checkout request.')
  }

  return (await response.json()) as RazorpayOrder
}
