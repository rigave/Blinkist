import { BookOpenText, Download, Gauge } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Cover } from './Cover'
import { useLibrary } from '../context/LibraryContext'

const features = [
  {
    number: '01',
    icon: BookOpenText,
    title: 'Original works, kept whole.',
    body: 'Every chapter follows the source text. No hot takes, no filler, no missing context.',
  },
  {
    number: '02',
    icon: Gauge,
    title: 'A pace that leaves room.',
    body: 'Listen at your speed, follow the transcript, and pause without losing the thread.',
  },
  {
    number: '03',
    icon: Download,
    title: 'Carry the archive with you.',
    body: 'Download a chapter for the commute, the walk, or the places with no signal.',
  },
]

export function FeatureSection() {
  const { publishedBooks } = useLibrary()
  return (
    <section className="section feature-section" id="how">
      <div className="container feature-grid">
        <div className="feature-copy">
          <h2 className="section-title">Built for ideas that deserve your attention.</h2>
          <p className="section-lede">
            A quieter alternative to the endless feed. Start with a voice, stay for the argument.
          </p>

          <div className="feature-list">
            {features.map((feature) => {
              const Icon = feature.icon
              return (
                <article className="feature-item" key={feature.number}>
                  <div className="feature-item__top">
                    <span className="feature-item__icon">
                      <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
                    </span>
                    <span className="feature-item__number">{feature.number}</span>
                  </div>
                  <h3>{feature.title}</h3>
                  <p>{feature.body}</p>
                </article>
              )
            })}
          </div>
        </div>

        <div className="desk-wrap">
          <div className="desk-panel">
            <div className="desk-panel__header">
              <div>
                <h3>Continue where you left off</h3>
              </div>
              <span className="desk-panel__count">03 / 25</span>
            </div>

            <div className="desk-panel__now">
              <Cover variant="speeches" size="sm" />
              <div>
                <p className="desk-panel__chapter">Chapter 01 of 05</p>
                <h4>The Great Fight</h4>
                <p className="desk-panel__meta">Speeches &amp; Writings</p>
              </div>
              <Link to="/login" className="desk-panel__play" aria-label="Start listening to The Great Fight">
                <span aria-hidden="true" />
              </Link>
            </div>

            <div className="desk-panel__wave" aria-hidden="true">
              {Array.from({ length: 34 }).map((_, index) => (
                <span key={index} style={{ height: `${18 + ((index * 13) % 42)}%` }} />
              ))}
            </div>

            <div className="desk-panel__modes">
              <span className="desk-panel__mode desk-panel__mode--active">Listen</span>
              <span className="desk-panel__mode">Read along</span>
              <span className="desk-panel__mode">Notes</span>
            </div>

            <div className="desk-panel__shelf">
              <p className="desk-panel__shelf-label">On the shelf</p>
              <ul>
                {publishedBooks.map((book) => (
                  <li key={book.id}>
                    <span>{book.shortTitle}</span>
                    <span>{book.chapters} chapters</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="desk-note">
            <span className="desk-note__mark" aria-hidden="true" />
            Every chapter is an invitation to sit with one idea a little longer.
          </div>
        </div>
      </div>
    </section>
  )
}
