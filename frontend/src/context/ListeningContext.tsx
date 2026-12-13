import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'
import { api, apiEnabled, ApiError } from '../lib/api'
import { useAuth } from './AuthContext'

const STORAGE_KEY = 'shruti.listening.v1'
const PROGRESS_INTERVAL_MS = 4_000

export type ChapterProgress = {
  chapterId: string
  positionSec: number
  updatedAt: number
}

type ListeningState = {
  saved: string[]
  progress: Record<string, ChapterProgress>
}

type ListeningContextValue = ListeningState & {
  isSaved: (bookId: string) => boolean
  toggleSave: (bookId: string) => void
  progressFor: (bookId: string) => ChapterProgress | undefined
  recordProgress: (bookId: string, chapterId: string, positionSec: number) => void
  clearProgress: (bookId: string) => void
  syncError: string
  syncing: boolean
  retrySync: () => void
}

const ListeningContext = createContext<ListeningContextValue | null>(null)

function readState(): ListeningState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { saved: [], progress: {} }
    const parsed = JSON.parse(raw) as Partial<ListeningState>
    return {
      saved: Array.isArray(parsed.saved) ? parsed.saved.filter((id): id is string => typeof id === 'string') : [],
      progress: parsed.progress && typeof parsed.progress === 'object' ? parsed.progress : {},
    }
  } catch {
    return { saved: [], progress: {} }
  }
}

function persist(state: ListeningState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Storage can be full or blocked; the session still works in memory.
  }
}

function errorMessage(error: unknown) {
  if (error instanceof ApiError) return error.message
  return 'Your library could not reach the Shruti API.'
}

export function ListeningProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const initial = readState()
  const [saved, setSaved] = useState<string[]>(initial.saved)
  const [progress, setProgress] = useState<Record<string, ChapterProgress>>(initial.progress)
  const [syncError, setSyncError] = useState('')
  const [syncing, setSyncing] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  const remoteReady = useRef(false)
  const pending = useRef(new Map<string, { chapterId: string; positionSec: number }>())
  const timers = useRef(new Map<string, number>())
  const lastSentAt = useRef(new Map<string, number>())

  useEffect(() => {
    persist({ saved, progress })
  }, [saved, progress])

  useEffect(() => {
    for (const timer of timers.current.values()) window.clearTimeout(timer)
    timers.current.clear()
    pending.current.clear()
    lastSentAt.current.clear()

    if (!apiEnabled) {
      remoteReady.current = false
      setSyncError('')
      return
    }

    if (!user) {
      remoteReady.current = false
      setSaved([])
      setProgress({})
      setSyncError('')
      return
    }

    let active = true
    setSyncing(true)
    setSyncError('')

    api.library
      .read()
      .then((snapshot) => {
        if (!active) return
        setSaved(Array.from(new Set(snapshot.saved)))
        setProgress(snapshot.progress)
        remoteReady.current = true
      })
      .catch((error) => {
        if (!active) return
        remoteReady.current = false
        if (!(error instanceof ApiError && error.status === 401)) setSyncError(errorMessage(error))
      })
      .finally(() => {
        if (active) setSyncing(false)
      })

    return () => {
      active = false
    }
  }, [user, reloadKey])

  useEffect(() => {
    return () => {
      for (const timer of timers.current.values()) window.clearTimeout(timer)
      timers.current.clear()
    }
  }, [])

  const isSaved = (bookId: string) => saved.includes(bookId)

  const toggleSave = (bookId: string) => {
    const wasSaved = saved.includes(bookId)
    const nextSaved = wasSaved ? saved.filter((id) => id !== bookId) : [...saved, bookId]
    setSaved(nextSaved)
    setSyncError('')

    if (!apiEnabled || !user || !remoteReady.current) return

    const request = wasSaved ? api.library.unsave(bookId) : api.library.save(bookId)
    request.catch((error) => {
      setSaved((current) =>
        wasSaved ? (current.includes(bookId) ? current : [...current, bookId]) : current.filter((id) => id !== bookId),
      )
      setSyncError(errorMessage(error))
    })
  }

  const sendProgress = (bookId: string, chapterId: string, positionSec: number) => {
    if (!apiEnabled || !user || !remoteReady.current) return
    lastSentAt.current.set(bookId, Date.now())
    pending.current.delete(bookId)

    api.library.saveProgress(bookId, chapterId, positionSec).catch((error) => {
      if (!(error instanceof ApiError && error.status === 401)) setSyncError(errorMessage(error))
    })
  }

  const queueProgress = (bookId: string, chapterId: string, positionSec: number) => {
    if (!apiEnabled || !user || !remoteReady.current) return
    pending.current.set(bookId, { chapterId, positionSec })

    if (timers.current.has(bookId)) return
    const last = lastSentAt.current.get(bookId) ?? 0
    const wait = Math.max(0, PROGRESS_INTERVAL_MS - (Date.now() - last))

    const timer = window.setTimeout(() => {
      timers.current.delete(bookId)
      const latest = pending.current.get(bookId)
      if (latest) sendProgress(bookId, latest.chapterId, latest.positionSec)
    }, wait)

    timers.current.set(bookId, timer)
  }

  const progressFor = (bookId: string) => progress[bookId]

  const recordProgress = (bookId: string, chapterId: string, positionSec: number) => {
    setProgress((current) => ({
      ...current,
      [bookId]: { chapterId, positionSec, updatedAt: Date.now() },
    }))
    queueProgress(bookId, chapterId, positionSec)
  }

  const clearProgress = (bookId: string) => {
    setProgress((current) => {
      const next = { ...current }
      delete next[bookId]
      return next
    })

    if (!apiEnabled || !user || !remoteReady.current) return
    api.library.clearProgress(bookId).catch((error) => {
      if (!(error instanceof ApiError && error.status === 401)) setSyncError(errorMessage(error))
    })
  }

  return (
    <ListeningContext.Provider
      value={{
        saved,
        progress,
        isSaved,
        toggleSave,
        progressFor,
        recordProgress,
        clearProgress,
        syncError,
        syncing,
        retrySync: () => setReloadKey((value) => value + 1),
      }}
    >
      {children}
    </ListeningContext.Provider>
  )
}

export function useListening() {
  const context = useContext(ListeningContext)
  if (!context) throw new Error('useListening must be used inside ListeningProvider')
  return context
}
