import { type CSSProperties, useState } from 'react'
import { ArrowUpRight, SlidersHorizontal } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLibrary } from '../context/LibraryContext'
import { Cover } from './Cover'

export function LibrarySection() {
  const [activeCategory, setActiveCategory] = useState('All')
  const { publishedBooks, publishedCategories } = useLibrary()

  const visibleBooks =
    activeCategory === 'All'
      ? publishedBooks
      : publishedBooks.filter((book) => book.category === activeCategory)

  return (
    <section className="section library-section" id="library">
      <div className="container">
        <div className="library-head">
          <div>
            <h2 className="section-title">A world of thought, in your pocket.</h2>
            <p className="section-lede">
              Begin with the works that still shape the arguments we have today.
            </p>
          </div>
          <a className="text-link text-link--right" href="#start">
            Browse every chapter
          </a>
        </div>

        <div className="filter-row">
          <span className="filter-row__label">
            <SlidersHorizontal size={16} strokeWidth={1.8} aria-hidden="true" />
            Filter
          </span>
          <div className="filter-chips" role="group" aria-label="Filter the archive by category">
            {publishedCategories.map((category) => (
              <button
                key={category}
                type="button"
                className={`filter-chip ${activeCategory === category ? 'filter-chip--active' : ''}`}
                aria-pressed={activeCategory === category}
                onClick={() => setActiveCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        <div className="book-grid">
          {visibleBooks.map((book, index) => (
            <article
              className="book-card"
              key={book.id}
              style={{ '--book-index': index } as CSSProperties}
            >
              <Link className="book-card__cover-link" to="/login" aria-label={`Listen to ${book.title}`}>
                <div className="book-card__cover">
                  <Cover variant={book.variant} size="lg" title={book.title} author={book.author} theme={book.coverTheme} />
                  <span className="book-card__action">
                    <span>Listen</span>
                    <ArrowUpRight size={16} strokeWidth={2} aria-hidden="true" />
                  </span>
                </div>
              </Link>
              <div className="book-card__info">
                <h3>{book.title}</h3>
                <p className="book-card__author">{book.author}</p>
                <p className="book-card__blurb">{book.blurb}</p>
                <div className="book-card__meta">
                  <span>{book.chapters} chapters</span>
                </div>
              </div>
            </article>
          ))}
        </div>

        {visibleBooks.length === 0 && (
          <p className="library-empty">New chapters are being prepared for this shelf.</p>
        )}
      </div>
    </section>
  )
}
