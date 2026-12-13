import { Bookmark, Headphones, Info, Play, RefreshCw } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLibrary } from '../context/LibraryContext'
import { useListening } from '../context/ListeningContext'
import { useBilling } from '../context/BillingContext'
import { BookTile } from '../components/BookTile'
import { Cover } from '../components/Cover'
import { bookChapters } from '../data/library'

const PREVIEW_SECONDS = 15

export function LibraryPage() {
  const { publishedBooks } = useLibrary()
  const { saved, progress, syncError, retrySync } = useListening()
  const { summary } = useBilling()

  const savedBooks = publishedBooks.filter((book) => saved.includes(book.id))

  const continueEntries = publishedBooks.flatMap((book) => {
    const entry = progress[book.id]
    if (!entry) return []
    const chapter = bookChapters(book).find((item) => item.id === entry.chapterId)
    return [{ book, entry, chapter }]
  })

  continueEntries.sort((a, b) => b.entry.updatedAt - a.entry.updatedAt)

  return (
    <div className="app-page">
      <header className="app-page__head">
        <h1>My library</h1>
        <p>Saved works, listening progress and everything included in your plan.</p>
      </header>

      {syncError && (
        <div className="notice-card notice-card--warning" role="alert">
          <Info size={17} strokeWidth={1.9} aria-hidden="true" />
          <p>{syncError}</p>
          <button type="button" className="text-link" onClick={retrySync}>
            <RefreshCw size={13} strokeWidth={2} aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      <section className="plan-strip" aria-labelledby="plan-title">
        <div className="plan-strip__icon">
          <Headphones size={22} strokeWidth={1.8} aria-hidden="true" />
        </div>
        <div>
          <h2 id="plan-title">{summary.plan}</h2>
          <p>
            {summary.tier === 'OPEN'
              ? 'You’re on the free plan, with three preview chapters and the full archive index.'
              : summary.expiresAt
                ? `Every chapter is open until ${new Date(summary.expiresAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}.`
                : 'Every chapter in the archive is open to you.'}
          </p>
        </div>
        <Link className="button button--outline" to="/app/membership">
          {summary.tier === 'OPEN' ? 'Compare plans' : 'Manage plan'}
        </Link>
      </section>

      {continueEntries.length > 0 && (
        <section className="app-section" aria-labelledby="continue-title">
          <div className="app-section__head">
            <h2 id="continue-title">Continue listening</h2>
          </div>
          <div className="continue-list">
            {continueEntries.map(({ book, entry, chapter }) => {
              const percent = Math.min(100, Math.round((entry.positionSec / PREVIEW_SECONDS) * 100))
              return (
                <Link className="continue-card" key={book.id} to={`/app/books/${book.id}`}>
                  <span className="continue-card__cover">
                    <Cover
                      variant={book.variant}
                      size="sm"
                      title={book.title}
                      author={book.author}
                      theme={book.coverTheme}
                    />
                  </span>
                  <span className="continue-card__body">
                    <strong>{book.title}</strong>
                    <small>{chapter ? chapter.title : 'Continue this work'}</small>
                    <span className="continue-card__track" aria-hidden="true">
                      <span style={{ width: `${percent}%` }} />
                    </span>
                  </span>
                  <span className="continue-card__resume">
                    <Play size={14} strokeWidth={2.2} fill="currentColor" aria-hidden="true" />
                    Resume
                  </span>
                </Link>
              )
            })}
          </div>
        </section>
      )}

      <section className="app-section" aria-labelledby="saved-title">
        <div className="app-section__head">
          <h2 id="saved-title">Saved for later</h2>
          {savedBooks.length > 0 && (
            <Link className="app-text-link" to="/app/explore">
              Find more works
            </Link>
          )}
        </div>
        {savedBooks.length > 0 ? (
          <div className="app-book-grid">
            {savedBooks.map((book) => (
              <BookTile key={book.id} book={book} />
            ))}
          </div>
        ) : (
          <div className="saved-empty">
            <Bookmark size={24} strokeWidth={1.6} aria-hidden="true" />
            <div>
              <h3>Your shelf is open.</h3>
              <p>Tap the bookmark on any work and it will wait for you here.</p>
            </div>
            <Link className="text-link" to="/app/explore">
              Browse the archive
            </Link>
          </div>
        )}
      </section>

      <section className="app-section" aria-labelledby="included-title">
        <div className="app-section__head">
          <h2 id="included-title">Included with your plan</h2>
          <Link className="app-text-link" to="/app/explore">
            See all works
          </Link>
        </div>
        <div className="app-book-grid">
          {publishedBooks.map((book) => (
            <BookTile key={book.id} book={book} />
          ))}
        </div>
      </section>
    </div>
  )
}
