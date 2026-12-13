import { Bookmark, Play } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { LibraryBook } from '../data/library'
import { useListening } from '../context/ListeningContext'
import { Cover } from './Cover'

export function BookTile({ book }: { book: LibraryBook }) {
  const { isSaved, toggleSave, progressFor } = useListening()
  const saved = isSaved(book.id)
  const progress = progressFor(book.id)
  const detailPath = `/app/books/${book.id}`

  return (
    <article className="app-book">
      <Link className="app-book__cover" to={detailPath}>
        <Cover variant={book.variant} size="lg" title={book.title} author={book.author} theme={book.coverTheme} />
        <span className="app-book__play" aria-hidden="true">
          <Play size={16} fill="currentColor" />
        </span>
      </Link>
      <div className="app-book__body">
        <div className="app-book__topline">
          <span>{book.category}</span>
          <button
            type="button"
            className={`app-book__save ${saved ? 'app-book__save--on' : ''}`}
            aria-label={`${saved ? 'Remove' : 'Save'} ${book.title}`}
            aria-pressed={saved}
            onClick={() => toggleSave(book.id)}
          >
            <Bookmark size={15} strokeWidth={1.9} fill={saved ? 'currentColor' : 'none'} />
          </button>
        </div>
        <h3>
          <Link to={detailPath}>{book.title}</Link>
        </h3>
        <p>{book.author}</p>
        <span className="app-book__meta">
          {book.chapters} chapters{progress ? ', in progress' : ''}
        </span>
      </div>
    </article>
  )
}
