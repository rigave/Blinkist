import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  type LibraryBook,
  seedBooks,
  uniqueBookId,
} from '../data/library'
import { useAuth } from './AuthContext'
import { api, apiEnabled, ApiError, type BookPayload } from '../lib/api'

const STORAGE_KEY = 'shruti.library.v1'

export type BookDraft = Omit<LibraryBook, 'id' | 'variant' | 'addedAt'> & {
  id?: string
  variant?: LibraryBook['variant']
  addedAt?: string
}

type LibraryContextValue = {
  books: LibraryBook[]
  categories: string[]
  publishedBooks: LibraryBook[]
  publishedCategories: string[]
  addBook: (draft: BookDraft) => Promise<LibraryBook>
  updateBook: (id: string, draft: BookDraft) => Promise<void>
  deleteBook: (id: string) => Promise<void>
  resetLibrary: () => Promise<void>
  catalogueError: string
  syncing: boolean
  catalogueReady: boolean
  reloadCatalogue: () => Promise<void>
}

const LibraryContext = createContext<LibraryContextValue | null>(null)

function readLibrary(): LibraryBook[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return seedBooks
    const parsed = JSON.parse(raw) as LibraryBook[]
    if (!Array.isArray(parsed) || parsed.length === 0) return seedBooks
    return parsed
  } catch {
    return seedBooks
  }
}

function persist(next: LibraryBook[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Storage can be full or blocked; the session still works in memory.
  }
}

function toPayload(book: LibraryBook): BookPayload {
  return {
    title: book.title,
    shortTitle: book.shortTitle,
    author: book.author,
    year: book.year,
    category: book.category,
    blurb: book.blurb,
    narrator: book.narrator,
    duration: book.duration,
    access: book.access ?? 'Open',
    status: book.status ?? 'Draft',
    coverTheme: book.coverTheme,
    variant: book.variant,
    hasAudio: Boolean(book.hasAudio),
    addedAt: book.addedAt,
    chapterList: book.chapterList ?? [],
  }
}

function syncMessage(action: string, error: unknown) {
  const detail = error instanceof ApiError ? error.message : 'the API did not answer'
  return `Could not ${action}. ${detail}`
}

export function LibraryProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [books, setBooks] = useState<LibraryBook[]>(() => (apiEnabled ? [] : readLibrary()))
  const [catalogueError, setCatalogueError] = useState('')
  const [syncing, setSyncing] = useState(false)
  const [catalogueReady, setCatalogueReady] = useState(!apiEnabled)

  const loadCatalogue = useCallback(async () => {
    if (!apiEnabled) return
    setSyncing(true)
    try {
      const next = user?.role === 'STAFF' ? await api.admin.listBooks() : await api.catalogue.list()
      setBooks(next)
      setCatalogueError('')
    } catch (error) {
      console.error('Could not load the Shruti catalogue', error)
      setCatalogueError(syncMessage('load the catalogue', error))
      setBooks((current) => (current.length > 0 ? current : readLibrary()))
    } finally {
      setSyncing(false)
      setCatalogueReady(true)
    }
  }, [user?.role, user?.email])

  useEffect(() => {
    if (!apiEnabled) return
    void loadCatalogue()
  }, [loadCatalogue])

  useEffect(() => {
    if (!apiEnabled) persist(books)
  }, [books])

  const addBook = async (draft: BookDraft) => {
    const localBook: LibraryBook = {
      ...draft,
      id: draft.id?.trim() || uniqueBookId(draft.title, books),
      variant: draft.variant ?? 'custom',
      addedAt: draft.addedAt ?? new Date().toISOString().slice(0, 10),
      status: draft.status ?? 'Draft',
    }
    setBooks((current) => [localBook, ...current])

    if (!apiEnabled) {
      persist([localBook, ...books])
      return localBook
    }

    setCatalogueError('')
    try {
      const saved = await api.admin.createBook(toPayload(localBook))
      setBooks((current) => current.map((book) => (book.id === localBook.id ? saved : book)))
      return saved
    } catch (error) {
      setBooks((current) => current.filter((book) => book.id !== localBook.id))
      setCatalogueError(syncMessage('add the work', error))
      throw error
    }
  }

  const updateBook = async (id: string, draft: BookDraft) => {
    const existing = books.find((book) => book.id === id)
    if (!existing) throw new Error('That work is not on this shelf.')

    const nextBook: LibraryBook = {
      ...existing,
      ...draft,
      id: existing.id,
      variant: draft.variant ?? existing.variant,
    }
    setBooks((current) => current.map((book) => (book.id === id ? nextBook : book)))

    if (!apiEnabled) {
      persist(books.map((book) => (book.id === id ? nextBook : book)))
      return
    }

    setCatalogueError('')
    try {
      const saved = await api.admin.updateBook(id, toPayload(nextBook))
      setBooks((current) => current.map((book) => (book.id === id ? saved : book)))
    } catch (error) {
      setBooks((current) => current.map((book) => (book.id === id ? existing : book)))
      setCatalogueError(syncMessage('update the work', error))
      throw error
    }
  }

  const deleteBook = async (id: string) => {
    const removed = books.find((book) => book.id === id)
    if (!removed) return
    setBooks((current) => current.filter((book) => book.id !== id))

    if (!apiEnabled) {
      persist(books.filter((book) => book.id !== id))
      return
    }

    setCatalogueError('')
    try {
      await api.admin.deleteBook(id)
    } catch (error) {
      setBooks((current) => [removed, ...current])
      setCatalogueError(syncMessage('remove the work', error))
      throw error
    }
  }

  const resetLibrary = async () => {
    if (!apiEnabled) {
      setBooks(seedBooks)
      persist(seedBooks)
      return
    }

    setCatalogueError('')
    try {
      setBooks(await api.admin.reset())
    } catch (error) {
      setCatalogueError(syncMessage('reset the catalogue', error))
      throw error
    }
  }

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(books.map((book) => book.category).filter(Boolean)))],
    [books],
  )

  const publishedBooks = useMemo(
    () => books.filter((book) => (book.status ?? 'Published') === 'Published'),
    [books],
  )

  const publishedCategories = useMemo(
    () => ['All', ...Array.from(new Set(publishedBooks.map((book) => book.category).filter(Boolean)))],
    [publishedBooks],
  )

  return (
    <LibraryContext.Provider
      value={{
        books,
        categories,
        publishedBooks,
        publishedCategories,
        addBook,
        updateBook,
        deleteBook,
        resetLibrary,
        catalogueError,
        syncing,
        catalogueReady,
        reloadCatalogue: loadCatalogue,
      }}
    >
      {children}
    </LibraryContext.Provider>
  )
}

export function useLibrary() {
  const context = useContext(LibraryContext)
  if (!context) throw new Error('useLibrary must be used inside LibraryProvider')
  return context
}
