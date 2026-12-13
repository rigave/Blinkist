import { useState } from 'react'
import { AlertCircle, BookPlus, CheckCircle2, Layers, LoaderCircle, Tags } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLibrary } from '../../context/LibraryContext'
import { apiEnabled, ApiError } from '../../lib/api'

export function AdminCategoriesPage() {
  const { books, categories, resetLibrary } = useLibrary()
  const [resetting, setResetting] = useState(false)
  const [message, setMessage] = useState<{ text: string; tone: 'success' | 'error' } | null>(null)
  const shelves = categories.filter((category) => category !== 'All')

  const reset = async () => {
    if (!window.confirm('Reset the catalogue to the four seeded works? This also removes added works.')) return
    setResetting(true)
    setMessage(null)
    try {
      await resetLibrary()
      setMessage({ text: 'The catalogue was restored to the four seeded works.', tone: 'success' })
    } catch (error) {
      setMessage({
        text: error instanceof ApiError ? error.message : 'The catalogue could not be reset.',
        tone: 'error',
      })
    } finally {
      setResetting(false)
    }
  }

  return (
    <div className="app-page admin-page">
      <header className="admin-page__head">
        <div>
          <h1>Categories</h1>
          <p>Shelves are created when you add a work.</p>
        </div>
        <Link className="button button--primary" to="/admin/books/new">
          <BookPlus size={18} strokeWidth={2} aria-hidden="true" />
          Add a book
        </Link>
      </header>

      <div className="admin-shelf-grid">
        {shelves.map((category) => {
          const count = books.filter((book) => book.category === category).length
          const chapters = books
            .filter((book) => book.category === category)
            .reduce((total, book) => total + book.chapters, 0)
          return (
            <article className="admin-shelf" key={category}>
              <span className="admin-shelf__icon" aria-hidden="true">
                <Tags size={18} strokeWidth={1.8} />
              </span>
              <h2>{category}</h2>
              <p>
                {count} {count === 1 ? 'work' : 'works'} · {chapters} chapters
              </p>
              <Link className="app-text-link" to={`/app/explore?q=${encodeURIComponent(category)}`}>
                Preview on the shelf
              </Link>
            </article>
          )
        })}

        <article className="admin-shelf admin-shelf--new">
          <span className="admin-shelf__icon" aria-hidden="true">
            <Layers size={18} strokeWidth={1.8} />
          </span>
          <h2>Start a new shelf</h2>
          <p>Open the editor and choose “Create a new shelf” in the details step.</p>
          <Link className="app-text-link" to="/admin/books/new">
            Add the first work
          </Link>
        </article>
      </div>

      <section className="admin-panel admin-reset" aria-labelledby="reset-title">
        <div>
          <h2 id="reset-title">{apiEnabled ? 'Reset the catalogue' : 'Local catalogue'}</h2>
          <p>
            {apiEnabled
              ? 'Restore the four seeded works. Every added, edited or unpublished work in the database is removed.'
              : 'This prototype stores changes in your browser. Reset it to return to the four seeded works, including any books you add or remove while reviewing the panel.'}
          </p>
          {message && (
            <p className={`admin-reset-message admin-reset-message--${message.tone}`} role="status">
              {message.tone === 'success' ? (
                <CheckCircle2 size={15} strokeWidth={2} aria-hidden="true" />
              ) : (
                <AlertCircle size={15} strokeWidth={2} aria-hidden="true" />
              )}
              {message.text}
            </p>
          )}
        </div>
        <button
          type="button"
          className="button button--outline button--small"
          disabled={resetting}
          onClick={() => void reset()}
        >
          {resetting ? (
            <LoaderCircle className="spin" size={15} strokeWidth={2} aria-hidden="true" />
          ) : (
            'Reset catalogue'
          )}
        </button>
      </section>
    </div>
  )
}
