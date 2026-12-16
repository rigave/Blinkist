import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  BarChart3,
  BookPlus,
  LayoutDashboard,
  LibraryBig,
  LockKeyhole,
  LogOut,
  Menu,
  Settings,
  Tags,
  X,
} from 'lucide-react'
import { Logo } from '../../components/Logo'
import { useAuth } from '../../context/AuthContext'
import { apiEnabled } from '../../lib/api'

const adminNav = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/books', label: 'All books', icon: LibraryBig },
  { to: '/admin/books/new', label: 'Add a book', icon: BookPlus },
  { to: '/admin/categories', label: 'Categories', icon: Tags },
]

const sectionTitles: Record<string, string> = {
  '/admin': 'Overview',
  '/admin/analytics': 'Analytics',
  '/admin/books': 'All books',
  '/admin/books/new': 'Add a book',
  '/admin/categories': 'Categories',
}

export function AdminShell() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)

  useEffect(() => {
    setMenuOpen(false)
    setProfileOpen(false)
  }, [location.pathname])

  useEffect(() => {
    document.body.classList.toggle('app-menu-open', menuOpen)
    return () => document.body.classList.remove('app-menu-open')
  }, [menuOpen])

  useEffect(() => {
    if (!menuOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [menuOpen])

  const logOut = () => {
    signOut()
    navigate('/login', { replace: true })
  }

  const initials = user?.name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const section =
    sectionTitles[location.pathname] ??
    (location.pathname.startsWith('/admin/books/') ? 'Edit book' : 'Admin')

  if (apiEnabled && user?.role !== 'STAFF') {
    return (
      <div className="not-found">
        <Logo />
        <LockKeyhole size={30} strokeWidth={1.6} aria-hidden="true" />
        <h1>Staff access only.</h1>
        <p>This console publishes and edits the catalogue. Sign in with a Shruti staff account to continue.</p>
        <div className="not-found__actions">
          <Link className="button button--primary" to="/app">
            Back to the archive
          </Link>
          <button type="button" className="button button--outline" onClick={logOut}>
            Use another account
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="app-layout admin-layout">
      <aside className={`app-sidebar admin-sidebar ${menuOpen ? 'app-sidebar--open' : ''}`} aria-label="Admin navigation">
        <div className="app-sidebar__head">
          <Logo />
          <button
            type="button"
            className="app-sidebar__close"
            aria-label="Close navigation"
            onClick={() => setMenuOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <span className="admin-stamp">
          <span>Staff console</span>
        </span>

        <nav className="app-nav" aria-label="Admin">
          <ul>
            {adminNav.map((item) => {
              const Icon = item.icon
              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) => {
                      const onNewWork = location.pathname === '/admin/books/new'
                      const editingWork =
                        item.to === '/admin/books' &&
                        location.pathname.startsWith('/admin/books/') &&
                        !onNewWork
                      const active = (isActive && !(item.to === '/admin/books' && onNewWork)) || editingWork
                      return `app-nav__link ${active ? 'app-nav__link--active' : ''}`
                    }}
                  >
                    <Icon size={19} strokeWidth={1.8} aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                </li>
              )
            })}
          </ul>

          <div className="app-nav__rule" />

          <ul>
            <li>
              <Link className="app-nav__link" to="/app">
                <ArrowLeft size={19} strokeWidth={1.8} aria-hidden="true" />
                <span>Back to archive</span>
              </Link>
            </li>
            <li>
              <Link className="app-nav__link" to="/app/settings">
                <Settings size={19} strokeWidth={1.8} aria-hidden="true" />
                <span>Settings</span>
              </Link>
            </li>
            <li>
              <button type="button" className="app-nav__link app-nav__link--button" onClick={logOut}>
                <LogOut size={19} strokeWidth={1.8} aria-hidden="true" />
                <span>Log out</span>
              </button>
            </li>
          </ul>
        </nav>

        <div className="app-sidebar__foot">
          <Tags size={16} strokeWidth={1.8} aria-hidden="true" />
          <p>Catalogue tools for the Shruti archive.</p>
        </div>
      </aside>

      {menuOpen && (
        <button
          type="button"
          className="app-sidebar__backdrop"
          aria-label="Close navigation"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <div className="app-layout__body">
        <header className="app-topbar admin-topbar">
          <button
            type="button"
            className="app-topbar__menu"
            aria-label="Open navigation"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(true)}
          >
            <Menu size={21} />
          </button>

          <div className="admin-topbar__title">
            <span className="admin-chip">Admin</span>
            <span>{section}</span>
          </div>

          <div className="admin-topbar__actions">
            <Link className="button button--outline button--small admin-topbar__view" to="/app">
              View archive
            </Link>

            <div className="app-profile">
              <button
                type="button"
                className="app-profile__button"
                aria-expanded={profileOpen}
                aria-label={`${initials || 'A'}, open account menu`}
                onClick={() => setProfileOpen((value) => !value)}
              >
                <span>{initials || 'A'}</span>
              </button>

              {profileOpen && (
                <div className="app-profile__menu">
                  <div className="app-profile__identity">
                    <strong>{user?.name}</strong>
                    <span>{user?.email}</span>
                  </div>
                  <Link to="/app/settings">Account settings</Link>
                  <Link to="/admin/analytics">Analytics</Link>
                  <Link to="/admin/categories">Categories</Link>
                  <button type="button" onClick={logOut}>
                    Log out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="app-main admin-main">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
