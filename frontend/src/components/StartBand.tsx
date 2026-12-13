import { ArrowRight, Headphones } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Cover } from './Cover'

export function StartBand() {
  return (
    <section className="start-band" id="start">
      <div className="container start-band__grid">
        <div className="start-band__copy">
          <h2>Start with fifteen minutes.</h2>
          <p>Pick a work. Press play. Keep what stays with you.</p>
          <Link className="button button--cream button--hero" to="/login">
            Listen free
            <ArrowRight size={18} strokeWidth={2.2} aria-hidden="true" />
          </Link>
          <p className="start-band__small">
            <Headphones size={15} strokeWidth={2} aria-hidden="true" />
            No card required
          </p>
        </div>

        <div className="start-band__art" aria-hidden="true">
          <div className="start-band__cover start-band__cover--one">
            <Cover variant="atheist" size="sm" />
          </div>
          <div className="start-band__cover start-band__cover--two">
            <Cover variant="caste" size="md" />
          </div>
          <div className="start-band__cover start-band__cover--three">
            <Cover variant="speeches" size="sm" />
          </div>
        </div>
      </div>
    </section>
  )
}
