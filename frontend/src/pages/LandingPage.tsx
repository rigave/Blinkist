import { Nav } from '../components/Nav'
import { Hero } from '../components/Hero'
import { FeatureSection } from '../components/FeatureSection'
import { LibrarySection } from '../components/LibrarySection'
import { QuoteBand } from '../components/QuoteBand'
import { PricingSection } from '../components/PricingSection'
import { StartBand } from '../components/StartBand'
import { Footer } from '../components/Footer'

export function LandingPage() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Nav />
      <main id="main">
        <Hero />
        <FeatureSection />
        <LibrarySection />
        <QuoteBand />
        <PricingSection />
        <StartBand />
      </main>
      <Footer />
    </>
  )
}
