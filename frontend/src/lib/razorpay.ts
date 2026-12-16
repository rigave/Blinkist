import type { BillingOrder } from './api'

type RazorpayPayment = {
  razorpay_payment_id: string
  razorpay_order_id: string
  razorpay_signature: string
}

type RazorpayOptions = {
  key: string
  amount: number
  currency: string
  name: string
  description: string
  order_id: string
  prefill: { email: string }
  theme: { color: string }
  handler: (payment: RazorpayPayment) => void
  modal: { ondismiss: () => void }
}

type RazorpayInstance = {
  open: () => void
  on: (event: string, handler: (response: unknown) => void) => void
}

type RazorpayConstructor = new (options: RazorpayOptions) => RazorpayInstance

declare global {
  interface Window {
    Razorpay?: RazorpayConstructor
  }
}

const SCRIPT_SRC = 'https://checkout.razorpay.com/v1/checkout.js'
let loader: Promise<RazorpayConstructor> | null = null

export class CheckoutCancelledError extends Error {
  constructor() {
    super('Checkout was closed before payment finished.')
    this.name = 'CheckoutCancelledError'
  }
}

function loadRazorpay(): Promise<RazorpayConstructor> {
  if (window.Razorpay) return Promise.resolve(window.Razorpay)
  if (loader) return loader

  loader = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT_SRC
    script.async = true
    script.onload = () => {
      if (window.Razorpay) resolve(window.Razorpay)
      else reject(new Error('Razorpay did not finish loading.'))
    }
    script.onerror = () => {
      loader = null
      reject(new Error('Could not load Razorpay checkout. Check your connection.'))
    }
    document.head.appendChild(script)
  })

  return loader
}

export async function openRazorpayCheckout(order: BillingOrder, email: string) {
  const Razorpay = await loadRazorpay()

  return new Promise<RazorpayPayment>((resolve, reject) => {
    let settled = false
    const checkout = new Razorpay({
      key: order.keyId,
      amount: order.amount,
      currency: order.currency,
      name: 'Shruti by MG World',
      description: `${order.plan.label} membership`,
      order_id: order.orderId,
      prefill: { email },
      theme: { color: '#7161EF' },
      handler: (payment) => {
        settled = true
        resolve(payment)
      },
      modal: {
        ondismiss: () => {
          if (!settled) reject(new CheckoutCancelledError())
        },
      },
    })

    checkout.on('payment.failed', () => {
      if (!settled) reject(new Error('Razorpay could not complete that payment.'))
    })

    checkout.open()
  })
}
