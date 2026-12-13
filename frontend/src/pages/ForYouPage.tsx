import { ArrowRight, Headphones, Play } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useLibrary } from '../context/LibraryContext'
import { BookTile } from '../components/BookTile'
import { Cover } from '../components/Cover'

export function ForYouPage() {
  const { user } = useAuth()
  const { publishedBooks } = useLibrary()
  const firstName = user?.name.split(' ')[0] || 'Listener'

  return (
    <div className="app-page">
      <header className="app-page__head">
        <h1>Good to see you, {firstName}.</h1>
        <p>Pick up an idea. Fifteen minutes is enough to begin.</p>
      </header>

      <section className="app-section" aria-labelledby="selected-title">
        <div className="app-section__head">
          <h2 id="selected-title">Selected just for you</h2>
          <Link className="app-text-link" to="/app/today">
            Today’s free listen
          </Link>
        </div>

        <article className="feature-listen">
          <div className="feature-listen__copy">
            <h3>Annihilation of Caste</h3>
            <p className="feature-listen__dek">
              The text that turned a private argument into a public reckoning. Begin with the opening chapter,
              free today.
            </p>
            <div className="feature-listen__meta">
              <span>Dr. B. R. Ambedkar</span>
              <span>8 chapters</span>
              <span>1936</span>
            </div>
            <Link className="button button--primary" to="/app/books/annihilation-of-caste">
              Start listening
              <ArrowRight size={17} strokeWidth={2.2} aria-hidden="true" />
            </Link>
          </div>

          <div className="feature-listen__cover">
            <Cover variant="caste" size="md" />
          </div>

          <div className="feature-listen__player">
            <Link
              className="feature-listen__play"
              to="/app/books/annihilation-of-caste"
              aria-label="Open Annihilation of Caste"
            >
              <Play size={20} fill="currentColor" aria-hidden="true" />
            </Link>
            <div>
              <strong>Chapter 01</strong>
              <span>
                <Headphones size={14} strokeWidth={2} aria-hidden="true" /> Preview narration
              </span>
            </div>
          </div>
        </article>
      </section>

      <section className="app-section" aria-labelledby="recommended-title">
        <div className="app-section__head">
          <h2 id="recommended-title">Recommended for you</h2>
          <Link className="app-text-link" to="/app/explore">
            Explore every work
          </Link>
        </div>
        <p className="app-section__lede">Begin with the works that still shape the arguments we have today.</p>

        <div className="app-book-grid">
          {publishedBooks.map((book) => (
            <BookTile key={book.id} book={book} />
          ))}
        </div>
      </section>

      <section className="app-quote">
        <p>“Caste is not a physical object like a wall of bricks. Caste is a notion; it is a state of the mind.”</p>
        <span>Dr. B. R. Ambedkar, Annihilation of Caste</span>
      </section>
    </div>
  )
}
