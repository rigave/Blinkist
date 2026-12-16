import { type FormEvent, useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Bookmark,
  CreditCard,
  Gift,
  GraduationCap,
  Headphones,
  Home,
  LayoutGrid,
  LifeBuoy,
  LogOut,
  Menu,
  MonitorPlay,
  PenLine,
  Search,
  Settings,
  X,
} from 'lucide-react'
import { Logo } from '../components/Logo'
import { useAuth } from '../context/AuthContext'
import { apiEnabled } from '../lib/api'

const mainNav = [
  { to: '/app', label: 'For you', icon: Home, end: true },
  { to: '/app/today', label: 'Today’s free listen', icon: Gift },
  { to: '/app/explore', label: 'Explore', icon: Search },
  { to: '/app/library', label: 'My library', icon: Bookmark },
  { to: '/app/spaces', label: 'Spaces', icon: LayoutGrid },
  { to: '/app/highlights', label: 'Highlights', icon: PenLine },
  { to: '/app/infographics', label: 'Infographics', icon: MonitorPlay },
  { to: '/app/masterclasses', label: 'Masterclasses', icon: GraduationCap },
]

const utilityNav = [
  { to: '/app/membership', label: 'Membership', icon: CreditCard },
  { to: '/app/settings', label: 'Settings', icon: Settings },
  { to: '/app/help', label: 'Help & support', icon: LifeBuoy },
]

export function AppShell() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [query, setQuery] = useState('')

  const params = new URLSearchParams(location.search)
  const searchQuery = location.pathname === '/app/explore' ? (params.get('q') ?? '') : ''

  useEffect(() => {
    setQuery(searchQuery)
  }, [searchQuery])

  useEffect(() => {
    setMenuOpen(false)
    setProfileOpen(false)
  }, [location.pathname, location.search])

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

  const submitSearch = (event: FormEvent) => {
    event.preventDefault()
    const value = query.trim()
    navigate(value ? `/app/explore?q=${encodeURIComponent(value)}` : '/app/explore')
  }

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

  return (
    <div className="app-layout">
      <aside className={`app-sidebar ${menuOpen ? 'app-sidebar--open' : ''}`} aria-label="Workspace navigation">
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

        <nav className="app-nav" aria-label="Account">
          <ul>
            {mainNav.map((item) => {
              const Icon = item.icon
              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) => `app-nav__link ${isActive ? 'app-nav__link--active' : ''}`}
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
            {utilityNav.map((item) => {
              const Icon = item.icon
              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    className={({ isActive }) => `app-nav__link ${isActive ? 'app-nav__link--active' : ''}`}
                  >
                    <Icon size={19} strokeWidth={1.8} aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                </li>
              )
            })}
            <li>
              <button type="button" className="app-nav__link app-nav__link--button" onClick={logOut}>
                <LogOut size={19} strokeWidth={1.8} aria-hidden="true" />
                <span>Log out</span>
              </button>
            </li>
          </ul>
        </nav>

        <div className="app-sidebar__foot">
          <Headphones size={16} strokeWidth={1.8} aria-hidden="true" />
          <p>Fifteen minutes at a time.</p>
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
        <header className="app-topbar">
          <button
            type="button"
            className="app-topbar__menu"
            aria-label="Open navigation"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(true)}
          >
            <Menu size={21} />
          </button>

          <form className="app-search" role="search" onSubmit={submitSearch}>
            <Search size={18} strokeWidth={1.9} aria-hidden="true" />
            <label className="visually-hidden" htmlFor="app-search-input">
              Search the archive
            </label>
            <input
              id="app-search-input"
              type="search"
              placeholder="Search works, chapters, ideas"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <button type="submit" aria-label="Submit search">
              <Search size={17} strokeWidth={2} aria-hidden="true" />
            </button>
          </form>

          <div className="app-profile">
            <button
              type="button"
              className="app-profile__button"
              aria-expanded={profileOpen}
              aria-label={`${initials || 'S'}, open account menu`}
              onClick={() => setProfileOpen((value) => !value)}
            >
              <span>{initials || 'S'}</span>
            </button>

            {profileOpen && (
              <div className="app-profile__menu">
                <div className="app-profile__identity">
                  <strong>{user?.name}</strong>
                  <span>{user?.email}</span>
                </div>
                <NavLink to="/app/membership">Membership</NavLink>
                <NavLink to="/app/settings">Settings</NavLink>
                {(!apiEnabled || user?.role === 'STAFF') && <NavLink to="/admin">Admin panel</NavLink>}
                <NavLink to="/app/help">Help &amp; support</NavLink>
                <button type="button" onClick={logOut}>
                  Log out
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="app-main">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
