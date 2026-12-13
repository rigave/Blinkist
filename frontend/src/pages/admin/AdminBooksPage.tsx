import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  BookPlus,
  CheckCircle2,
  LibraryBig,
  LoaderCircle,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { useLibrary } from '../../context/LibraryContext'
import { apiEnabled, ApiError } from '../../lib/api'
import { Cover } from '../../components/Cover'
import type { BookStatus } from '../../data/library'

type ToastState = { message: string; tone?: 'success' | 'error' } | null

export function AdminBooksPage() {
  const { books, deleteBook, syncing, catalogueError, reloadCatalogue } = useLibrary()
  const location = useLocation()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<'All' | BookStatus>('All')
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [toast, setToast] = useState<ToastState>((location.state as ToastState) ?? null)

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 4200)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    if (location.state) navigate(location.pathname, { replace: true, state: null })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const remove = async (id: string, title: string) => {
    setDeletingId(id)
    try {
      await deleteBook(id)
      setConfirmId(null)
      setToast({ message: `“${title}” was removed from the catalogue.`, tone: 'success' })
    } catch (error) {
      setToast({
        message: error instanceof ApiError ? error.message : 'The work could not be removed.',
        tone: 'error',
      })
    } finally {
      setDeletingId(null)
    }
  }

  const visible = books.filter((book) => {
    const bookStatus = book.status ?? 'Published'
    const matchesStatus = status === 'All' || bookStatus === status
    if (!matchesStatus) return false
    if (!query.trim()) return true
    const haystack = `${book.title} ${book.author} ${book.category}`.toLowerCase()
    return haystack.includes(query.trim().toLowerCase())
  })

  return (
    <div className="app-page admin-page">
      {toast && (
        <div className={`admin-toast ${toast.tone === 'error' ? 'admin-toast--error' : ''}`} role="status">
          {toast.tone === 'error' ? (
            <AlertCircle size={17} strokeWidth={2.1} aria-hidden="true" />
          ) : (
            <CheckCircle2 size={17} strokeWidth={2.1} aria-hidden="true" />
          )}
          {toast.message}
          <button type="button" aria-label="Dismiss message" onClick={() => setToast(null)}>
            <X size={15} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
      )}

      {catalogueError && (
        <div className="notice-card notice-card--error" role="alert">
          <AlertCircle size={17} strokeWidth={2} aria-hidden="true" />
          <p>{catalogueError}</p>
          <button type="button" className="text-link" onClick={() => void reloadCatalogue()}>
            <RefreshCw size={13} strokeWidth={2} aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      <header className="admin-page__head">
        <div>
          <h1>All books</h1>
          <p>Every work in the archive, published or still in preparation.</p>
        </div>
        <Link className="button button--primary" to="/admin/books/new">
          <BookPlus size={18} strokeWidth={2} aria-hidden="true" />
          Add a book
        </Link>
      </header>

      <div className="admin-toolbar">
        <div className="admin-search">
          <Search size={17} strokeWidth={1.9} aria-hidden="true" />
          <label className="visually-hidden" htmlFor="admin-book-search">
            Search books
          </label>
          <input
            id="admin-book-search"
            type="search"
            placeholder="Search by title, author or category"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>

        <div className="filter-chips" role="group" aria-label="Filter by status">
          {(['All', 'Published', 'Draft'] as const).map((item) => (
            <button
              key={item}
              type="button"
              className={`filter-chip ${status === item ? 'filter-chip--active' : ''}`}
              aria-pressed={status === item}
              onClick={() => setStatus(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {visible.length > 0 ? (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <caption className="visually-hidden">Books in the catalogue</caption>
            <thead>
              <tr>
                <th scope="col">Work</th>
                <th scope="col">Shelf</th>
                <th scope="col">Chapters</th>
                <th scope="col">Access</th>
                <th scope="col">Status</th>
                <th scope="col">
                  <span className="visually-hidden">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {visible.map((book) => {
                const bookStatus = book.status ?? 'Published'
                return (
                  <tr key={book.id}>
                    <td>
                      <div className="admin-table__work">
                        <span className="admin-table__cover">
                          <Cover
                            variant={book.variant}
                            size="xs"
                            title={book.title}
                            author={book.author}
                            theme={book.coverTheme}
                          />
                        </span>
                        <span>
                          <Link to={`/admin/books/${book.id}`}>{book.title}</Link>
                          <small>{book.author}</small>
                        </span>
                      </div>
                    </td>
                    <td>
                      <span className="admin-muted">{book.category}</span>
                    </td>
                    <td>
                      <span className="admin-muted">{book.chapters}</span>
                    </td>
                    <td>
                      <span className="admin-access">{book.access ?? 'Open'}</span>
                    </td>
                    <td>
                      <span className={`admin-status admin-status--${bookStatus.toLowerCase()}`}>
                        {bookStatus}
                      </span>
                    </td>
                    <td>
                      {confirmId === book.id ? (
                        <div className="admin-confirm">
                          <span>Delete?</span>
                          <button
                            type="button"
                            className="admin-confirm__yes"
                            disabled={deletingId === book.id}
                            onClick={() => void remove(book.id, book.title)}
                          >
                            {deletingId === book.id ? 'Removing…' : 'Yes'}
                          </button>
                          <button type="button" onClick={() => setConfirmId(null)}>
                            No
                          </button>
                        </div>
                      ) : (
                        <div className="admin-row-actions">
                          <Link
                            className="admin-icon-button"
                            to={`/admin/books/${book.id}`}
                            aria-label={`Edit ${book.title}`}
                          >
                            <Pencil size={15} strokeWidth={1.9} aria-hidden="true" />
                          </Link>
                          <button
                            type="button"
                            className="admin-icon-button admin-icon-button--danger"
                            aria-label={`Delete ${book.title}`}
                            onClick={() => setConfirmId(book.id)}
                          >
                            <Trash2 size={15} strokeWidth={1.9} aria-hidden="true" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : syncing && books.length === 0 ? (
        <div className="app-empty admin-empty" role="status">
          <LoaderCircle className="spin" size={30} strokeWidth={1.5} aria-hidden="true" />
          <h2>Opening the catalogue…</h2>
          <p>The works are loading from the archive API.</p>
        </div>
      ) : (
        <div className="app-empty admin-empty">
          <LibraryBig size={30} strokeWidth={1.5} aria-hidden="true" />
          <h2>No works on this shelf.</h2>
          <p>Try a different search, or add the first work to this list.</p>
          <Link className="button button--primary" to="/admin/books/new">
            Add a book
          </Link>
        </div>
      )}

      <p className="admin-footnote">
        {visible.length} of {books.length} works shown.{' '}
        {apiEnabled
          ? 'Changes here are written to the archive API.'
          : 'Changes here are saved in this browser until the API is connected.'}
      </p>
    </div>
  )
}
