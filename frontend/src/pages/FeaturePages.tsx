import { GraduationCap, LayoutGrid, LifeBuoy, MonitorPlay, PenLine } from 'lucide-react'
import { Link } from 'react-router-dom'

type FeaturePageProps = {
  icon: typeof LayoutGrid
  title: string
  lede: string
  emptyTitle: string
  emptyCopy: string
  actionLabel?: string
  actionTo?: string
}

function FeaturePage({
  icon: Icon,
  title,
  lede,
  emptyTitle,
  emptyCopy,
  actionLabel = 'Explore the archive',
  actionTo = '/app/explore',
}: FeaturePageProps) {
  return (
    <div className="app-page">
      <header className="app-page__head app-page__head--settings">
        <span className="settings-mark" aria-hidden="true">
          <Icon size={22} strokeWidth={1.8} />
        </span>
        <div>
          <h1>{title}</h1>
          <p>{lede}</p>
        </div>
      </header>

      <div className="app-empty app-empty--roomy">
        <Icon size={30} strokeWidth={1.5} aria-hidden="true" />
        <h2>{emptyTitle}</h2>
        <p>{emptyCopy}</p>
        <Link className="button button--primary" to={actionTo}>
          {actionLabel}
        </Link>
      </div>
    </div>
  )
}

export function SpacesPage() {
  return (
    <FeaturePage
      icon={LayoutGrid}
      title="Spaces"
      lede="Small rooms for long ideas. Gather around a work with other listeners."
      emptyTitle="The first room is being prepared."
      emptyCopy="Spaces will open with a guided listen and a quiet place to compare notes."
    />
  )
}

export function HighlightsPage() {
  return (
    <FeaturePage
      icon={PenLine}
      title="Highlights"
      lede="Keep the lines that stay with you, then return to them later."
      emptyTitle="No highlights yet."
      emptyCopy="Highlight a passage while you read along and it will wait for you here."
    />
  )
}

export function InfographicsPage() {
  return (
    <FeaturePage
      icon={MonitorPlay}
      title="Infographics"
      lede="Visual notes for the ideas you hear."
      emptyTitle="The drawing board is clear."
      emptyCopy="Infographics will turn key arguments into simple maps you can keep."
    />
  )
}

export function MasterclassesPage() {
  return (
    <FeaturePage
      icon={GraduationCap}
      title="Masterclasses"
      lede="Longer conversations, deeper dives and room for the full argument."
      emptyTitle="The first masterclass is being prepared."
      emptyCopy="We are building longer sessions around the works that reward another hour."
    />
  )
}

export function HelpPage() {
  return (
    <div className="app-page">
      <header className="app-page__head app-page__head--settings">
        <span className="settings-mark" aria-hidden="true">
          <LifeBuoy size={22} strokeWidth={1.8} />
        </span>
        <div>
          <h1>Help &amp; support</h1>
          <p>A real person reads every message.</p>
        </div>
      </header>

      <div className="help-grid">
        <section className="settings-card">
          <h2>Getting started</h2>
          <p>Pick a work, open the first chapter, and press play. Your place is saved as you listen.</p>
        </section>
        <section className="settings-card">
          <h2>Membership</h2>
          <p>Compare the Open shelf, Scholar and Patron plans on the membership page.</p>
          <Link className="text-link" to="/#pricing">
            See memberships
          </Link>
        </section>
        <section className="settings-card">
          <h2>Still stuck?</h2>
          <p>Write to us at hello@shruti.app and tell us what happened.</p>
          <a className="text-link" href="mailto:hello@shruti.app">
            Email support
          </a>
        </section>
      </div>
    </div>
  )
}
