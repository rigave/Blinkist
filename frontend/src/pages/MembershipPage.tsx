import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Check,
  CheckCircle2,
  CreditCard,
  Info,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { useBilling } from '../context/BillingContext'
import { apiEnabled, type BillingPlan, type BillingTier } from '../lib/api'
import { formatRupees } from '../lib/plans'

const tierRank: Record<BillingTier, number> = { OPEN: 0, SCHOLAR: 1, PATRON: 2 }

const features: Record<BillingPlan['id'], string[]> = {
  scholar_monthly: [
    'Every chapter in the archive',
    'Offline downloads',
    'Transcripts and listening notes',
    'New releases included',
    'Two devices',
  ],
  patron_yearly: [
    'Everything in Scholar',
    'Early access to new works',
    'Monthly live listening room',
    'A patron’s note in each release',
    'Four devices',
  ],
}

function formatDate(value: string | null) {
  if (!value) return ''
  return new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function MembershipPage() {
  const { summary, loading, pendingPlan, error, configured, startCheckout, clearError } = useBilling()
  const [notice, setNotice] = useState('')

  const choosePlan = async (plan: BillingPlan['id']) => {
    setNotice('')
    clearError()
    try {
      await startCheckout(plan)
      setNotice('Your membership is active. Every chapter is now open.')
    } catch {
      // BillingContext keeps the API message for the callout below.
    }
  }

  return (
    <div className="app-page membership-page">
      <header className="app-page__head">
        <h1>Membership</h1>
        <p>One archive, three ways in. Your place and your notes stay with you.</p>
      </header>

      <section className="membership-status" aria-labelledby="membership-status-title">
        <span className="membership-status__icon" aria-hidden="true">
          <ShieldCheck size={22} strokeWidth={1.8} />
        </span>
        <div>
          <p className="membership-status__eyebrow">Current access</p>
          <h2 id="membership-status-title">{loading ? 'Checking your plan…' : summary.plan}</h2>
          <p>
            {summary.tier === 'OPEN'
              ? 'Three free preview chapters from every work, plus the full archive index.'
              : summary.expiresAt
                ? `Every chapter is open until ${formatDate(summary.expiresAt)}.`
                : 'Every chapter is open.'}
          </p>
        </div>
        <span className={`app-pill ${summary.tier !== 'OPEN' ? 'app-pill--accent' : ''}`}>
          {summary.tier === 'OPEN' ? 'Free' : summary.tier === 'PATRON' ? 'Patron' : 'Scholar'}
        </span>
      </section>

      {!apiEnabled && (
        <div className="notice-card" role="status">
          <Info size={17} strokeWidth={1.9} aria-hidden="true" />
          <p>
            This is the local prototype. Set <code>VITE_API_URL</code> and add Razorpay keys to turn on checkout.
          </p>
        </div>
      )}

      {apiEnabled && !loading && !configured && (
        <div className="notice-card notice-card--warning" role="status">
          <LockKeyhole size={17} strokeWidth={1.9} aria-hidden="true" />
          <p>Checkout is not configured yet. Add `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` on the API.</p>
        </div>
      )}

      {error && (
        <div className="notice-card notice-card--error" role="alert">
          <Info size={17} strokeWidth={1.9} aria-hidden="true" />
          <p>{error}</p>
          <button type="button" className="text-link" onClick={clearError}>
            Dismiss
          </button>
        </div>
      )}

      {notice && (
        <div className="notice-card notice-card--success" role="status">
          <CheckCircle2 size={17} strokeWidth={1.9} aria-hidden="true" />
          <p>{notice}</p>
        </div>
      )}

      <div className="membership-grid">
        <article className="membership-plan membership-plan--open">
          <div className="membership-plan__head">
            <span className="membership-plan__kicker">Open shelf</span>
            <h2>Free</h2>
            <p>A way in, without a card.</p>
          </div>
          <ul className="membership-plan__features">
            {['3 preview chapters', 'The full archive index', 'Standard audio quality', 'One device'].map((feature) => (
              <li key={feature}>
                <Check size={15} strokeWidth={2.2} aria-hidden="true" />
                {feature}
              </li>
            ))}
          </ul>
          <span className="membership-plan__action membership-plan__action--static">
            {summary.tier === 'OPEN' ? 'Current plan' : 'Included'}
          </span>
        </article>

        {summary.plans.map((plan) => {
          const included = tierRank[summary.tier] >= tierRank[plan.tier === 'Patron' ? 'PATRON' : 'SCHOLAR']
          const busy = pendingPlan === plan.id
          const disabled = included || !configured || loading || Boolean(pendingPlan)

          return (
            <article className={`membership-plan ${plan.id === 'scholar_monthly' ? 'membership-plan--featured' : ''}`} key={plan.id}>
              {plan.id === 'scholar_monthly' && <span className="membership-plan__flag">Most chosen</span>}
              <div className="membership-plan__head">
                <span className="membership-plan__kicker">{plan.label}</span>
                <h2>{formatRupees(plan.amountPaise)}</h2>
                <p>{plan.cadence}</p>
              </div>
              <ul className="membership-plan__features">
                {features[plan.id].map((feature) => (
                  <li key={feature}>
                    <Check size={15} strokeWidth={2.2} aria-hidden="true" />
                    {feature}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="button button--primary membership-plan__action"
                disabled={disabled}
                onClick={() => void choosePlan(plan.id)}
              >
                {busy ? 'Opening checkout…' : included ? 'Included in your plan' : `Choose ${plan.label}`}
                {!busy && !included && <ArrowRight size={16} strokeWidth={2.2} aria-hidden="true" />}
              </button>
            </article>
          )
        })}
      </div>

      <p className="membership-secure">
        <CreditCard size={16} strokeWidth={1.9} aria-hidden="true" />
        Payments are processed by Razorpay. Shruti never stores card details.
      </p>

      <section className="app-section" aria-labelledby="payment-history-title">
        <div className="app-section__head">
          <h2 id="payment-history-title">Payment history</h2>
          <Link className="app-text-link" to="/app/help">
            Need help?
          </Link>
        </div>

        {summary.payments.length > 0 ? (
          <div className="payment-list">
            {summary.payments.map((payment) => (
              <article className="payment-row" key={payment.id}>
                <div>
                  <strong>{payment.plan}</strong>
                  <span>{formatDate(payment.createdAt)}</span>
                </div>
                <span className={`payment-row__status payment-row__status--${payment.status.toLowerCase()}`}>
                  {payment.status}
                </span>
                <span className="payment-row__amount">{formatRupees(payment.amountPaise)}</span>
              </article>
            ))}
          </div>
        ) : (
          <div className="saved-empty">
            <Sparkles size={24} strokeWidth={1.6} aria-hidden="true" />
            <div>
              <h3>No payments yet.</h3>
              <p>Your receipts will appear here after a membership is activated.</p>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
