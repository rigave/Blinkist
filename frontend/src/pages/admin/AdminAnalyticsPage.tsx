import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bookmark,
  Clock3,
  CreditCard,
  FileAudio,
  Headphones,
  Info,
  LibraryBig,
  RefreshCw,
  Users,
} from 'lucide-react'
import { useLibrary } from '../../context/LibraryContext'
import { useListening } from '../../context/ListeningContext'
import { api, apiEnabled, ApiError, type AdminAnalytics } from '../../lib/api'
import { formatRupees } from '../../lib/plans'
import { bookChapters } from '../../data/library'

function formatDate(value: string) {
  return new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

function statusLabel(value: string) {
  return value.toLowerCase().replaceAll('_', ' ')
}

export function AdminAnalyticsPage() {
  const { books, catalogueError } = useLibrary()
  const { saved, progress } = useListening()
  const [remote, setRemote] = useState<AdminAnalytics | null>(null)
  const [loading, setLoading] = useState(apiEnabled)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!apiEnabled) {
      setLoading(false)
      return
    }
    let active = true
    setLoading(true)
    setError('')

    api.admin
      .analytics()
      .then((data) => {
        if (active) setRemote(data)
      })
      .catch((caught) => {
        if (!active) return
        if (!(caught instanceof ApiError && caught.status === 401)) {
          setError(caught instanceof ApiError ? caught.message : 'Could not load analytics.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [reloadKey])

  const local = useMemo(() => {
    const chapterCount = books.reduce((total, book) => total + bookChapters(book).length, 0)
    const listeningMinutes = Math.round(
      books.reduce(
        (total, book) => total + bookChapters(book).reduce((sum, chapter) => sum + chapter.durationSec, 0),
        0,
      ) / 60,
    )
    const progressBooks = books
      .filter((book) => progress[book.id])
      .map((book) => book.title)

    return {
      chapterCount,
      listeningMinutes,
      topSaved: books
        .filter((book) => saved.includes(book.id))
        .map((book) => ({ bookId: book.id, title: book.title, author: book.author, count: 1 })),
      progressBooks,
    }
  }, [books, progress, saved])

  const catalogue = remote?.catalogue ?? {
    works: books.length,
    published: books.filter((book) => (book.status ?? 'Published') === 'Published').length,
    drafts: books.filter((book) => book.status === 'Draft').length,
    chapters: local.chapterCount,
    listeningMinutes: local.listeningMinutes,
  }

  const stats = [
    { label: 'Works', value: String(catalogue.works), icon: LibraryBig },
    { label: 'Published', value: String(catalogue.published), icon: Clock3 },
    { label: 'Chapters', value: String(catalogue.chapters), icon: FileAudio },
    { label: 'Listening minutes', value: String(catalogue.listeningMinutes), icon: Headphones },
  ]

  const maxSignup = Math.max(1, ...(remote?.signups.map((day) => day.count) ?? [1]))
  const topSaved = remote?.topSaved ?? local.topSaved
  const planCounts = new Map((remote?.billing.plans ?? []).map((row) => [row.plan, row.count]))
  const activePlans = ['SCHOLAR_MONTHLY', 'SCHOLAR_YEARLY', 'PATRON_YEARLY']

  return (
    <div className="app-page admin-page">
      <header className="admin-page__head">
        <div>
          <h1>What the archive is doing.</h1>
          <p>Catalogue health, listening and membership signals in one place.</p>
        </div>
        <Link className="button button--outline" to="/admin/books">
          <LibraryBig size={17} strokeWidth={2} aria-hidden="true" />
          Manage catalogue
        </Link>
      </header>

      {(catalogueError || error) && (
        <div className="notice-card notice-card--error" role="alert">
          <Info size={17} strokeWidth={1.9} aria-hidden="true" />
          <p>{error || catalogueError}</p>
          <button type="button" className="text-link" onClick={() => setReloadKey((value) => value + 1)}>
            <RefreshCw size={13} strokeWidth={2} aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      <section className="admin-stats" aria-label="Catalogue totals">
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

      {!apiEnabled ? (
        <div className="notice-card" role="status">
          <Info size={17} strokeWidth={1.9} aria-hidden="true" />
          <p>
            Catalogue totals are live from this prototype. Listener, save and membership counts appear here once
            <code> VITE_API_URL </code> is connected.
          </p>
        </div>
      ) : loading ? (
        <div className="admin-panel admin-analytics-loading" role="status">
          <RefreshCw size={17} strokeWidth={1.9} aria-hidden="true" />
          Reading the archive…
        </div>
      ) : remote ? (
        <>
          <section className="admin-stats admin-stats--wide" aria-label="Audience and membership">
            <article className="admin-stat">
              <span className="admin-stat__icon" aria-hidden="true">
                <Users size={19} strokeWidth={1.8} />
              </span>
              <strong>{remote.audience.listeners}</strong>
              <span>Listener accounts</span>
            </article>
            <article className="admin-stat">
              <span className="admin-stat__icon" aria-hidden="true">
                <Headphones size={19} strokeWidth={1.8} />
              </span>
              <strong>{remote.audience.activeListeners}</strong>
              <span>Started a work</span>
            </article>
            <article className="admin-stat">
              <span className="admin-stat__icon" aria-hidden="true">
                <Bookmark size={19} strokeWidth={1.8} />
              </span>
              <strong>{remote.audience.saves}</strong>
              <span>Saved works</span>
            </article>
            <article className="admin-stat">
              <span className="admin-stat__icon" aria-hidden="true">
                <CreditCard size={19} strokeWidth={1.8} />
              </span>
              <strong>{remote.billing.activeSubscriptions}</strong>
              <span>Active memberships</span>
            </article>
            <article className="admin-stat admin-stat--cream">
              <span className="admin-stat__icon" aria-hidden="true">
                <CreditCard size={19} strokeWidth={1.8} />
              </span>
              <strong>{formatRupees(remote.billing.planValuePaise)}</strong>
              <span>Active plan value</span>
            </article>
          </section>

          <div className="admin-split">
            <section className="admin-panel" aria-labelledby="signups-title">
              <div className="admin-panel__head">
                <div>
                  <h2 id="signups-title">New accounts</h2>
                  <p>The last fourteen days, including today.</p>
                </div>
                <span className="admin-chip admin-chip--outline">
                  {remote.signups.reduce((total, day) => total + day.count, 0)} new
                </span>
              </div>

              <div className="analytics-bars" role="img" aria-label="New accounts per day for the last fourteen days">
                {remote.signups.map((day) => (
                  <span className="analytics-bar" key={day.date}>
                    <span
                      className="analytics-bar__fill"
                      style={{ height: `${Math.max(6, (day.count / maxSignup) * 100)}%` }}
                      title={`${day.date}: ${day.count}`}
                    />
                    <small>{new Date(day.date).getDate()}</small>
                  </span>
                ))}
              </div>
            </section>

            <aside className="admin-panel admin-panel--cream" aria-labelledby="mix-title">
              <h2 id="mix-title">Membership mix</h2>
              <p className="admin-panel__lede">Active plans by tier.</p>
              <ul className="analytics-mix">
                {activePlans.map((plan) => {
                  const count = planCounts.get(plan) ?? 0
                  const total = Math.max(1, remote.billing.activeSubscriptions)
                  return (
                    <li key={plan}>
                      <span>
                        <strong>{plan}</strong>
                        <small>{count} active</small>
                      </span>
                      <span className="analytics-mix__track" aria-hidden="true">
                        <span style={{ width: `${Math.round((count / total) * 100)}%` }} />
                      </span>
                    </li>
                  )
                })}
              </ul>
              <p className="admin-panel__note">
                <Info size={14} strokeWidth={1.9} aria-hidden="true" />
                Plan value is the total of active memberships, not recurring revenue.
              </p>
            </aside>
          </div>

          <div className="admin-split">
            <section className="admin-panel" aria-labelledby="saved-title">
              <div className="admin-panel__head">
                <div>
                  <h2 id="saved-title">Most saved works</h2>
                  <p>What listeners are keeping for later.</p>
                </div>
              </div>
              {topSaved.length > 0 ? (
                <ul className="analytics-list">
                  {topSaved.map((work) => (
                    <li key={work.bookId}>
                      <span>
                        <strong>{work.title}</strong>
                        <small>{work.author}</small>
                      </span>
                      <span>{work.count}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="admin-empty-line">No saved works yet.</p>
              )}
            </section>

            <section className="admin-panel" aria-labelledby="listening-title">
              <div className="admin-panel__head">
                <div>
                  <h2 id="listening-title">Most started</h2>
                  <p>Works with a listening position recorded.</p>
                </div>
              </div>
              {remote.topListening.length > 0 ? (
                <ul className="analytics-list">
                  {remote.topListening.map((work) => (
                    <li key={work.bookId}>
                      <span>
                        <strong>{work.title}</strong>
                        <small>{work.author}</small>
                      </span>
                      <span>{work.count}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="admin-empty-line">No listening positions yet.</p>
              )}
            </section>
          </div>

          <section className="admin-panel" aria-labelledby="payments-title">
            <div className="admin-panel__head">
              <div>
                <h2 id="payments-title">Recent payments</h2>
                <p>The newest Razorpay records, including pending checkouts.</p>
              </div>
            </div>
            {remote.billing.recent.length > 0 ? (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <caption className="visually-hidden">Recent payments</caption>
                  <thead>
                    <tr>
                      <th scope="col">Customer</th>
                      <th scope="col">Plan</th>
                      <th scope="col">Status</th>
                      <th scope="col">Amount</th>
                      <th scope="col">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {remote.billing.recent.map((payment) => (
                      <tr key={payment.id}>
                        <td>{payment.customer}</td>
                        <td>{payment.plan}</td>
                        <td>
                          <span className="admin-access">{statusLabel(payment.status)}</span>
                        </td>
                        <td>{formatRupees(payment.amountPaise)}</td>
                        <td>{formatDate(payment.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="admin-empty-line">No checkout records yet.</p>
            )}
          </section>
        </>
      ) : (
        <div className="notice-card notice-card--warning" role="status">
          <Info size={17} strokeWidth={1.9} aria-hidden="true" />
          <p>Audience analytics need the API and a reachable database.</p>
        </div>
      )}

      {!apiEnabled && local.progressBooks.length > 0 && (
        <section className="admin-panel">
          <div className="admin-panel__head">
            <div>
              <h2>In progress in this browser</h2>
              <p>Local listening positions that will sync when the API is connected.</p>
            </div>
          </div>
          <ul className="analytics-list">
            {local.progressBooks.map((title) => (
              <li key={title}>
                <span>
                  <strong>{title}</strong>
                  <small>Saved locally</small>
                </span>
                <span>1</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
