import { ArrowUpRight, BookPlus, Check, CircleDashed, Clock3, FileAudio, LibraryBig, Tags } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLibrary } from '../../context/LibraryContext'
import { Cover } from '../../components/Cover'

export function AdminOverviewPage() {
  const { books, categories } = useLibrary()
  const published = books.filter((book) => (book.status ?? 'Published') === 'Published')
  const drafts = books.filter((book) => book.status === 'Draft')
  const chapters = books.reduce((total, book) => total + book.chapters, 0)
  const recent = [...books]
    .sort((a, b) => (b.addedAt ?? '').localeCompare(a.addedAt ?? ''))
    .slice(0, 4)

  const stats = [
    { label: 'Works in catalogue', value: String(books.length), icon: LibraryBig },
    { label: 'Chapters', value: String(chapters), icon: FileAudio },
    { label: 'Published', value: String(published.length), icon: Check },
    { label: 'Drafts', value: String(drafts.length), icon: CircleDashed },
  ]

  return (
    <div className="app-page admin-page">
      <header className="admin-page__head">
        <div>
          <h1>The archive desk.</h1>
          <p>Add works, prepare chapters and keep the shelf in order.</p>
        </div>
        <Link className="button button--primary" to="/admin/books/new">
          <BookPlus size={18} strokeWidth={2} aria-hidden="true" />
          Add a book
        </Link>
      </header>

      <section className="admin-stats" aria-label="Catalogue at a glance">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <article className="admin-stat" key={stat.label}>
              <span className="admin-stat__icon" aria-hidden="true">
                <Icon size={19} strokeWidth={1.8} />
              </span>
              <strong>{stat.value}</strong>
              <span>{stat.label}</span>
            </article>
          )
        })}
      </section>

      <div className="admin-split">
        <section className="admin-panel" aria-labelledby="recent-title">
          <div className="admin-panel__head">
            <div>
              <h2 id="recent-title">Recently added</h2>
              <p>The newest works on the shelf.</p>
            </div>
            <Link className="app-text-link" to="/admin/books">
              All books
            </Link>
          </div>

          <ul className="admin-recent">
            {recent.map((book) => (
              <li key={book.id}>
                <Link className="admin-recent__link" to={`/admin/books/${book.id}`}>
                  <span className="admin-recent__cover">
                    <Cover
                      variant={book.variant}
                      size="xs"
                      title={book.title}
                      author={book.author}
                      theme={book.coverTheme}
                    />
                  </span>
                  <span className="admin-recent__body">
                    <strong>{book.title}</strong>
                    <span>
                      {book.author} · {book.chapters} chapters
                    </span>
                  </span>
                  <span className={`admin-status admin-status--${(book.status ?? 'Published').toLowerCase()}`}>
                    {book.status ?? 'Published'}
                  </span>
                  <ArrowUpRight size={16} strokeWidth={1.9} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <aside className="admin-panel admin-panel--cream" aria-labelledby="checklist-title">
          <h2 id="checklist-title">Before you publish</h2>
          <p className="admin-panel__lede">A short pass keeps the catalogue consistent.</p>

          <ul className="admin-checklist">
            <li>
              <Check size={16} strokeWidth={2.2} aria-hidden="true" />
              Title and author match the source edition.
            </li>
            <li>
              <Check size={16} strokeWidth={2.2} aria-hidden="true" />
              Chapters counted from the narration, not the contents page.
            </li>
            <li>
              <Check size={16} strokeWidth={2.2} aria-hidden="true" />
              A cover theme is chosen and reads well at thumbnail size.
            </li>
            <li>
              <Check size={16} strokeWidth={2.2} aria-hidden="true" />
              Audio is uploaded before the work is marked published.
            </li>
          </ul>

          <div className="admin-panel__note">
            <Clock3 size={15} strokeWidth={1.9} aria-hidden="true" />
            Drafts stay hidden from listeners until published.
          </div>

          <Link className="button button--primary button--small" to="/admin/books/new">
            Start a new work
          </Link>
        </aside>
      </div>

      <section className="admin-panel admin-categories-strip" aria-labelledby="categories-title">
        <div className="admin-panel__head">
          <div>
            <h2 id="categories-title">Shelves</h2>
            <p>{categories.length - 1} categories are carrying the archive.</p>
          </div>
          <Link className="app-text-link" to="/admin/categories">
            Manage
          </Link>
        </div>
        <div className="admin-chip-row">
          {categories
            .filter((category) => category !== 'All')
            .map((category) => (
              <span className="admin-chip admin-chip--outline" key={category}>
                <Tags size={13} strokeWidth={1.9} aria-hidden="true" />
                {category}
              </span>
            ))}
        </div>
      </section>
    </div>
  )
}
