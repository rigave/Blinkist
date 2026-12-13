import { Check, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const plans = [
  {
    name: 'Open shelf',
    price: '₹0',
    cadence: 'always',
    description: 'A way in, without a card.',
    features: ['3 preview chapters', 'The full archive index', 'Standard audio quality', 'One device'],
    cta: 'Start free',
    featured: false,
  },
  {
    name: 'Scholar',
    price: '₹199',
    cadence: 'per month',
    description: 'For the listener who keeps going.',
    features: [
      'Every chapter in the archive',
      'Offline downloads',
      'Transcripts and listening notes',
      'New releases included',
      'Two devices',
    ],
    cta: 'Choose Scholar',
    featured: true,
  },
  {
    name: 'Patron',
    price: '₹1,999',
    cadence: 'per year',
    description: 'The whole archive, one annual gift.',
    features: [
      'Everything in Scholar',
      'Early access to new works',
      'Monthly live listening room',
      'Supporter badge',
      'Save ₹389 a year',
    ],
    cta: 'Become a Patron',
    featured: false,
  },
]

export function PricingSection() {
  const { user } = useAuth()

  return (
    <section className="section pricing-section" id="pricing">
      <div className="container">
        <div className="pricing-head">
          <div>
            <h2 className="section-title">Choose how you listen.</h2>
          </div>
          <p className="pricing-head__note">
            One archive, three ways in. Cancel whenever you like, and keep your notes.
          </p>
        </div>

        <div className="pricing-grid">
          {plans.map((plan) => (
            <article className={`price-card ${plan.featured ? 'price-card--featured' : ''}`} key={plan.name}>
              {plan.featured && <span className="price-card__flag">Recommended</span>}
              <div className="price-card__top">
                <h3>{plan.name}</h3>
                <p>{plan.description}</p>
              </div>

              <div className="price-card__price">
                <span className="price-card__amount">{plan.price}</span>
                <span className="price-card__cadence">{plan.cadence}</span>
              </div>

              <Link
                className={`button price-card__cta ${
                  plan.featured ? 'button--cream' : 'button--outline'
                }`}
                to={user ? '/app/membership' : '/login'}
              >
                {plan.cta}
              </Link>

              <ul className="price-card__features">
                {plan.features.map((feature) => (
                  <li key={feature}>
                    <Check size={16} strokeWidth={2.2} aria-hidden="true" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>

        <p className="pricing-secure">
          <ShieldCheck size={17} strokeWidth={1.8} aria-hidden="true" />
          Secure checkout with Razorpay. No ads, ever.
        </p>
      </div>
    </section>
  )
}
