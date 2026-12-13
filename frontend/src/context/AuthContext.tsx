import { createContext, type ReactNode, useContext, useEffect, useState } from 'react'
import { api, apiEnabled, ApiError, getToken, setToken, type ApiUser } from '../lib/api'

export type SessionUser = {
  name: string
  email: string
  provider: 'email' | 'google' | 'apple'
  role?: 'LISTENER' | 'STAFF'
}

type AuthContextValue = {
  user: SessionUser | null
  signIn: (email: string, password?: string) => Promise<void>
  signUp: (name: string, email: string, password: string) => Promise<void>
  signInDemo: (email: string, provider?: SessionUser['provider']) => void
  signOut: () => void
  updateName: (name: string) => Promise<void>
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>
}

const STORAGE_KEY = 'shruti.session'

const AuthContext = createContext<AuthContextValue | null>(null)

function readSession(): SessionUser | null {
  if (apiEnabled && !getToken()) return null
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as SessionUser) : null
  } catch {
    return null
  }
}

function nameFromEmail(email: string) {
  const local = email.split('@')[0] ?? ''
  const cleaned = local.replace(/[._-]+/g, ' ').trim()
  if (!cleaned) return 'Listener'
  return cleaned.replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function persistSession(user: SessionUser) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user))
  } catch {
    // The in-memory session still works when storage is blocked.
  }
}

function clearSession() {
  setToken(null)
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Nothing else to clear.
  }
}

function toSession(user: ApiUser): SessionUser {
  return { name: user.name, email: user.email, provider: 'email', role: user.role }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(readSession)

  const signIn = async (email: string, password?: string) => {
    if (apiEnabled) {
      const result = await api.auth.login({ email, password: password ?? '' })
      setToken(result.token)
      const nextUser = toSession(result.user)
      setUser(nextUser)
      persistSession(nextUser)
      return
    }

    const nextUser: SessionUser = {
      email,
      name: nameFromEmail(email),
      provider: 'email',
      role: 'STAFF',
    }
    setUser(nextUser)
    persistSession(nextUser)
  }

  const signUp = async (name: string, email: string, password: string) => {
    if (!apiEnabled) {
      await signIn(email)
      return
    }
    const result = await api.auth.register({ name: name.trim() || undefined, email, password })
    setToken(result.token)
    const nextUser = toSession(result.user)
    setUser(nextUser)
    persistSession(nextUser)
  }

  const signInDemo = (email: string, provider: SessionUser['provider'] = 'email') => {
    const nextUser: SessionUser = {
      email,
      name: provider === 'email' ? nameFromEmail(email) : 'Listener',
      provider,
      role: 'STAFF',
    }
    setUser(nextUser)
    persistSession(nextUser)
  }

  const signOut = () => {
    clearSession()
    setUser(null)
  }

  const updateName = async (name: string) => {
    if (!user) return
    const previous = user
    const nextUser = { ...user, name }
    setUser(nextUser)
    persistSession(nextUser)

    if (!apiEnabled) return
    try {
      const { user: fresh } = await api.auth.updateName(name)
      const savedUser = toSession(fresh)
      setUser(savedUser)
      persistSession(savedUser)
    } catch (error) {
      setUser(previous)
      persistSession(previous)
      throw error
    }
  }

  const changePassword = async (currentPassword: string, newPassword: string) => {
    if (!apiEnabled) {
      throw new ApiError(0, 'Password changes need the connected Shruti API.')
    }
    await api.auth.changePassword(currentPassword, newPassword)
  }

  useEffect(() => {
    const expire = () => {
      clearSession()
      setUser(null)
    }
    window.addEventListener('shruti:session-expired', expire)
    return () => window.removeEventListener('shruti:session-expired', expire)
  }, [])

  useEffect(() => {
    if (!apiEnabled || !getToken()) return
    let active = true
    api.auth
      .me()
      .then(({ user: fresh }) => {
        if (!active) return
        const nextUser = toSession(fresh)
        setUser(nextUser)
        persistSession(nextUser)
      })
      .catch((error) => {
        if (!active) return
        if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
          clearSession()
          setUser(null)
        }
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <AuthContext.Provider value={{ user, signIn, signUp, signInDemo, signOut, updateName, changePassword }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
