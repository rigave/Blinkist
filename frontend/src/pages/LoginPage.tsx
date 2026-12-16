import { type FormEvent, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Headphones, LockKeyhole } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { ApiError, apiEnabled } from '../lib/api'
import { Logo } from '../components/Logo'
import { Cover } from '../components/Cover'

export function LoginPage() {
  const { user, signIn, signUp, signInDemo } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  const from = (location.state as { from?: string } | null)?.from ?? '/app'

  if (user) return <Navigate to={from} replace />

  const continueWithEmail = async (event: FormEvent) => {
    event.preventDefault()
    setError('')

    const value = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setError('Enter a valid email address.')
      return
    }

    if (!apiEnabled) {
      void signIn(value)
      navigate(from, { replace: true })
      return
    }

    if (!password) {
      setError('Enter your password.')
      return
    }
    if (mode === 'register' && password.length < 8) {
      setError('Use at least 8 characters for your password.')
      return
    }

    setPending(true)
    try {
      if (mode === 'register') await signUp(name, value, password)
      else await signIn(value, password)
      navigate(from, { replace: true })
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Could not sign you in. Try again.')
    } finally {
      setPending(false)
    }
  }

  const continueWithProvider = (provider: 'google' | 'apple') => {
    signInDemo(provider === 'google' ? 'listener@gmail.com' : 'listener@icloud.com', provider)
    navigate(from, { replace: true })
  }

  const title = !apiEnabled
    ? 'Log in or sign up'
    : mode === 'register'
      ? 'Create your account'
      : 'Welcome back'

  return (
    <div className="auth-page">
      <header className="auth-page__header container">
        <Logo />
        <Link className="auth-back" to="/">
          <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" />
          Back to home
        </Link>
      </header>

      <main className="auth-page__main container">
        <section className="auth-story">
          <h1>Pick up the thread.</h1>
          <p>Your place, your notes and your next fifteen minutes are waiting.</p>

          <div className="auth-story__art" aria-hidden="true">
            <div className="auth-story__cover auth-story__cover--one">
              <Cover variant="caste" size="sm" />
            </div>
            <div className="auth-story__cover auth-story__cover--two">
              <Cover variant="atheist" size="md" />
            </div>
            <div className="auth-story__cover auth-story__cover--three">
              <Cover variant="speeches" size="sm" />
            </div>
            <span className="auth-story__note">
              <Headphones size={16} strokeWidth={2} aria-hidden="true" />
              The archive is ready when you are
            </span>
          </div>
        </section>

        <section className="auth-card" aria-labelledby="auth-title">
          <h2 id="auth-title">{title}</h2>
          <p className="auth-card__lede">One account for the whole archive.</p>

          {!apiEnabled && (
            <>
              <div className="oauth-row">
                <button type="button" className="oauth-button" onClick={() => continueWithProvider('google')}>
                  <span className="oauth-glyph" aria-hidden="true">
                    G
                  </span>
                  Google
                </button>
                <button type="button" className="oauth-button" onClick={() => continueWithProvider('apple')}>
                  <svg className="oauth-apple" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="currentColor"
                      d="M16.37 1.43c0 1.14-.42 2.2-1.26 3.17-.99 1.16-2.17 1.83-3.45 1.73-.05-.98.4-2.06 1.22-3.03.84-.99 2.15-1.74 3.49-1.87ZM20.94 17.1c-.55 1.27-.81 1.84-1.52 2.94-.99 1.53-2.39 3.43-4.12 3.44-1.54.02-1.93-.99-4.01-.98-2.08.01-2.52 1-4.06.98-1.73-.01-3.05-1.73-4.04-3.25-2.77-4.24-3.06-9.22-1.35-11.87 1.21-1.88 3.12-2.98 4.91-2.98 1.83 0 2.98 1 4.49 1 1.47 0 2.36-1 4.48-1 1.59 0 3.27.87 4.47 2.37-3.93 2.15-3.29 7.76.75 9.35Z"
                    />
                  </svg>
                  Apple
                </button>
              </div>

              <div className="auth-divider">
                <span>or</span>
              </div>
            </>
          )}

          <form className="auth-form" onSubmit={continueWithEmail} noValidate>
            {apiEnabled && mode === 'register' && (
              <>
                <label htmlFor="auth-name">Name</label>
                <input
                  id="auth-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  placeholder="Your name"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value)
                    setError('')
                  }}
                />
              </>
            )}

            <label htmlFor="auth-email">Email address</label>
            <input
              id="auth-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value)
                setError('')
              }}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'auth-error' : undefined}
            />

            {apiEnabled && (
              <>
                <label htmlFor="auth-password">Password</label>
                <input
                  id="auth-password"
                  name="password"
                  type="password"
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  placeholder={mode === 'register' ? 'At least 8 characters' : 'Your password'}
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value)
                    setError('')
                  }}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? 'auth-error' : undefined}
                />
              </>
            )}

            {error && (
              <p className="form-error" id="auth-error" role="alert">
                {error}
              </p>
            )}
            <button className="button button--primary auth-submit" type="submit" disabled={pending}>
              {pending ? 'One moment…' : apiEnabled ? (mode === 'register' ? 'Create account' : 'Log in') : 'Continue'}
              {!pending && <ArrowRight size={17} strokeWidth={2.2} aria-hidden="true" />}
            </button>
          </form>

          {apiEnabled && (
            <p className="auth-switch">
              {mode === 'login' ? 'New to Shruti?' : 'Already have an account?'}{' '}
              <button
                type="button"
                className="auth-switch__button"
                onClick={() => {
                  setMode(mode === 'login' ? 'register' : 'login')
                  setError('')
                }}
              >
                {mode === 'login' ? 'Create an account' : 'Log in'}
              </button>
            </p>
          )}

          <p className="auth-terms">
            By continuing, you agree to our <Link to="/terms">Terms of Use</Link> and{' '}
            <Link to="/privacy">Privacy Policy</Link>.
          </p>

          <p className="auth-secure">
            <LockKeyhole size={14} strokeWidth={2} aria-hidden="true" />
            Your account is protected. No ads, ever.
          </p>
        </section>
      </main>
    </div>
  )
}
