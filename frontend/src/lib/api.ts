import type { Chapter, LibraryBook } from '../data/library'

const API_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '')
const TOKEN_KEY = 'shruti.token'
// Render's free tier spins down after 15 minutes idle and can take 50s+ to wake,
// so the first request after a sleep needs a much longer budget than a warm API.
const REQUEST_TIMEOUT_MS = 60_000

/** True when a backend URL is configured; the prototype stays local otherwise. */
export const apiEnabled = API_URL.length > 0

export type ApiRole = 'LISTENER' | 'STAFF'

export type ApiUser = {
  name: string
  email: string
  provider: 'email'
  role?: ApiRole
}

export type BookPayload = {
  title: string
  shortTitle?: string
  author: string
  year: string
  category: string
  blurb: string
  narrator?: string
  duration?: string
  access: 'Open' | 'Scholar' | 'Patron'
  status: 'Published' | 'Draft'
  coverTheme?: 'violet' | 'cream' | 'ink' | 'periwinkle'
  variant?: 'caste' | 'speeches' | 'visa' | 'atheist' | 'custom'
  hasAudio: boolean
  addedAt?: string
  chapterList: Chapter[]
}

export type ListeningSnapshot = {
  saved: string[]
  progress: Record<string, { chapterId: string; positionSec: number; updatedAt: number }>
}

export type BillingTier = 'OPEN' | 'SCHOLAR' | 'PATRON'

export type BillingPlan = {
  id: 'scholar_monthly' | 'patron_yearly'
  label: 'Scholar' | 'Patron'
  cadence: string
  tier: 'Scholar' | 'Patron'
  amountPaise: number
  periodDays: number
  currency: string
}

export type BillingPayment = {
  id: string
  planId: string | null
  plan: string
  status: 'PENDING' | 'ACTIVE' | 'FAILED' | 'PAST_DUE' | 'CANCELED' | 'EXPIRED' | 'REFUNDED'
  amountPaise: number
  currency: string
  currentPeriodEnd: string | null
  createdAt: string
}

export type BillingSummary = {
  configured: boolean
  tier: BillingTier
  plan: string
  expiresAt: string | null
  current: BillingPayment | null
  payments: BillingPayment[]
  plans: BillingPlan[]
  currency: string
}

export type AudioPlayback = {
  url: string
  expiresIn: number
  expiresAt: string
  isPreview: boolean
}

export type AudioUploadTicket = {
  uploadUrl: string
  key: string
  expiresIn: number
  maxBytes: number
  fileName?: string
}

/** Mirrors the API's accepted types so the picker can name a deterministic mime type. */
export const audioContentTypes: Record<string, string> = {
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  aac: 'audio/aac',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  webm: 'audio/webm',
}

export function audioContentTypeFor(fileName: string) {
  const extension = fileName.split('.').pop()?.toLowerCase() ?? ''
  return audioContentTypes[extension] ?? ''
}

export type BillingOrder = {
  orderId: string
  amount: number
  currency: string
  keyId: string
  plan: {
    id: BillingPlan['id']
    label: BillingPlan['label']
    amountPaise: number
    periodDays: number
  }
}

export type AnalyticsTopWork = {
  bookId: string
  title: string
  author: string
  count: number
}

export type AnalyticsPayment = {
  id: string
  plan: string
  status: BillingPayment['status']
  amountPaise: number
  currency: string
  createdAt: string
  customer: string
}

export type AdminAnalytics = {
  generatedAt: string
  catalogue: {
    works: number
    published: number
    drafts: number
    chapters: number
    listeningMinutes: number
  }
  audience: {
    listeners: number
    staff: number
    activeListeners: number
    saves: number
  }
  billing: {
    activeSubscriptions: number
    planValuePaise: number
    currency: string
    plans: { plan: string; count: number }[]
    tiers: { tier: BillingTier; count: number }[]
    recent: AnalyticsPayment[]
  }
  topSaved: AnalyticsTopWork[]
  topListening: AnalyticsTopWork[]
  signups: { date: string; count: number }[]
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    // Storage can be blocked; requests still work for this tab.
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!apiEnabled) throw new ApiError(0, 'The Shruti API is not configured.')

  const headers = new Headers(init.headers)
  headers.set('Accept', 'application/json')
  if (init.body) headers.set('Content-Type', 'application/json')
  const token = getToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, { ...init, headers, signal: controller.signal })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiError(0, 'The Shruti API took too long to answer. Try again.')
    }
    throw new ApiError(0, 'Cannot reach the Shruti API. Check that the server is running.')
  } finally {
    window.clearTimeout(timer)
  }

  if (!response.ok) {
    let message = 'Something went wrong.'
    try {
      const body = (await response.json()) as { error?: string }
      if (body.error) message = body.error
    } catch {
      // Keep the generic message when the body is not JSON.
    }

    if (response.status === 401 && token) {
      window.dispatchEvent(new CustomEvent('shruti:session-expired'))
    }
    throw new ApiError(response.status, message)
  }

  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

function json(method: 'POST' | 'PUT' | 'PATCH', body: unknown): RequestInit {
  return { method, body: JSON.stringify(body) }
}

export const api = {
  auth: {
    register: (payload: { name?: string; email: string; password: string }) =>
      request<{ token: string; user: ApiUser }>('/auth/register', json('POST', payload)),
    login: (payload: { email: string; password: string }) =>
      request<{ token: string; user: ApiUser }>('/auth/login', json('POST', payload)),
    me: () => request<{ user: ApiUser }>('/auth/me'),
    updateName: (name: string) =>
      request<{ user: ApiUser }>('/auth/me', json('PATCH', { name })),
    changePassword: (currentPassword: string, newPassword: string) =>
      request<void>('/auth/password', json('PATCH', { currentPassword, newPassword })),
  },
  catalogue: {
    list: async () => (await request<{ books: LibraryBook[] }>('/catalogue/books')).books,
    get: async (id: string) =>
      (await request<{ book: LibraryBook }>(`/catalogue/books/${encodeURIComponent(id)}`)).book,
  },
  billing: {
    summary: () => request<BillingSummary>('/billing/summary'),
    createOrder: (plan: BillingPlan['id']) =>
      request<BillingOrder>('/billing/orders', json('POST', { plan })),
    verify: (payload: { orderId: string; paymentId: string; signature: string }) =>
      request<BillingSummary>('/billing/verify', json('POST', payload)),
  },
  admin: {
    listBooks: async () => (await request<{ books: LibraryBook[] }>('/admin/books')).books,
    analytics: () => request<AdminAnalytics>('/admin/analytics'),
    createBook: async (payload: BookPayload) =>
      (await request<{ book: LibraryBook }>('/admin/books', json('POST', payload))).book,
    updateBook: async (id: string, payload: BookPayload) =>
      (await request<{ book: LibraryBook }>(`/admin/books/${encodeURIComponent(id)}`, json('PUT', payload))).book,
    deleteBook: (id: string) =>
      request<void>(`/admin/books/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    reset: async () =>
      (await request<{ books: LibraryBook[] }>('/admin/catalogue/reset', { method: 'POST' })).books,
  },
  uploads: {
    status: () => request<{ configured: boolean; maxBytes: number }>('/admin/uploads/status'),
    ticket: (payload: { fileName: string; contentType: string; size: number; bookId?: string }) =>
      request<AudioUploadTicket>('/admin/uploads/audio', json('POST', payload)),
    remove: (key: string) =>
      request<void>(`/admin/uploads/audio?key=${encodeURIComponent(key)}`, { method: 'DELETE' }),
  },
  audio: {
    chapter: (bookId: string, chapterId: string) =>
      request<AudioPlayback>(
        `/library/books/${encodeURIComponent(bookId)}/chapters/${encodeURIComponent(chapterId)}/audio`,
      ),
    preview: (bookId: string, chapterId: string) =>
      request<AudioPlayback>(
        `/catalogue/books/${encodeURIComponent(bookId)}/chapters/${encodeURIComponent(chapterId)}/audio`,
      ),
  },
  library: {
    read: () => request<ListeningSnapshot>('/library'),
    save: (bookId: string) =>
      request<void>(`/library/saved/${encodeURIComponent(bookId)}`, { method: 'PUT' }),
    unsave: (bookId: string) =>
      request<void>(`/library/saved/${encodeURIComponent(bookId)}`, { method: 'DELETE' }),
    saveProgress: (bookId: string, chapterId: string, positionSec: number) =>
      request<void>(`/library/progress/${encodeURIComponent(bookId)}`, json('PUT', { chapterId, positionSec })),
    clearProgress: (bookId: string) =>
      request<void>(`/library/progress/${encodeURIComponent(bookId)}`, { method: 'DELETE' }),
  },
}

/**
 * Sends the file straight to R2 with the presigned PUT. XMLHttpRequest is used
 * only because fetch cannot report upload progress for a 40 MB chapter.
 */
export function uploadAudioFile(
  ticket: AudioUploadTicket,
  file: File,
  contentType: string,
  onProgress?: (percent: number) => void,
) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('PUT', ticket.uploadUrl)
    xhr.setRequestHeader('Content-Type', contentType)

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100))
      }
    }

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.(100)
        resolve()
        return
      }
      reject(new ApiError(xhr.status, 'Storage rejected the upload. Check the bucket CORS policy.'))
    }
    xhr.onerror = () =>
      reject(new ApiError(0, 'The audio upload failed. Check the bucket CORS policy and try again.'))

    xhr.send(file)
  })
}

/** Signed playback URL for a chapter: member route when signed in, public preview otherwise. */
export function resolveChapterAudio(bookId: string, chapterId: string) {
  if (!apiEnabled) return Promise.resolve<AudioPlayback | null>(null)
  return getToken() ? api.audio.chapter(bookId, chapterId) : api.audio.preview(bookId, chapterId)
}
