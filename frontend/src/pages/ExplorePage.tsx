import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { SearchX } from 'lucide-react'
import { useLibrary } from '../context/LibraryContext'
import { BookTile } from '../components/BookTile'
import { bookChapters } from '../data/library'

export function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [category, setCategory] = useState('All')
  const { publishedBooks, publishedCategories } = useLibrary()
  const query = searchParams.get('q')?.trim() ?? ''

  const visibleBooks = publishedBooks.filter((book) => {
    const inCategory = category === 'All' || book.category === category
    if (!query) return inCategory
    const chapterTitles = bookChapters(book)
      .map((chapter) => chapter.title)
      .join(' ')
    const haystack =
      `${book.title} ${book.author} ${book.category} ${book.blurb} ${chapterTitles}`.toLowerCase()
    return inCategory && haystack.includes(query.toLowerCase())
  })

  const chapters = publishedBooks.reduce((total, book) => total + book.chapters, 0)

  const clearSearch = () => {
    const next = new URLSearchParams(searchParams)
    next.delete('q')
    setSearchParams(next)
  }

  return (
    <div className="app-page">
      <header className="app-page__head">
        <h1>Explore the archive</h1>
        <p>
          {publishedBooks.length} {publishedBooks.length === 1 ? 'work' : 'works'}. {chapters} chapters. Begin
          anywhere.
        </p>
      </header>

      <div className="explore-toolbar">
        <div className="filter-chips" role="group" aria-label="Filter by category">
          {publishedCategories.map((item) => (
            <button
              key={item}
              type="button"
              className={`filter-chip ${category === item ? 'filter-chip--active' : ''}`}
              aria-pressed={category === item}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>

        {query && (
          <button type="button" className="explore-clear" onClick={clearSearch}>
            Clear “{query}”
          </button>
        )}
      </div>

      {query && (
        <p className="explore-result">
          {visibleBooks.length} {visibleBooks.length === 1 ? 'work' : 'works'} found for “{query}”
        </p>
      )}

      {visibleBooks.length > 0 ? (
        <section aria-labelledby="explore-results-title">
          <h2 className="visually-hidden" id="explore-results-title">
            Works in the archive
          </h2>
          <div className="app-book-grid app-book-grid--explore">
            {visibleBooks.map((book) => (
              <BookTile key={book.id} book={book} />
            ))}
          </div>
        </section>
      ) : (
        <div className="app-empty">
          <SearchX size={28} strokeWidth={1.6} aria-hidden="true" />
          <h2>Nothing on this shelf yet.</h2>
          <p>Try another category or search for a different idea.</p>
          <button
            type="button"
            className="button button--primary"
            onClick={() => {
              setCategory('All')
              clearSearch()
            }}
          >
            Show every work
          </button>
        </div>
      )}
    </div>
  )
}
