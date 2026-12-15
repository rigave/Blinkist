import type { Book, Chapter } from '@prisma/client'
import { Router, type Request } from 'express'
import { canPlayChapter, requiredTierLabel, topTier } from '../audio-access.js'
import { prisma } from '../db.js'
import { asyncHandler, HttpError } from '../http.js'
import { requireAuth } from '../middleware/auth.js'
import { audioStorageConfigured, signAudioPlayback } from '../storage/audio.js'

type ChapterWithBook = Chapter & { book: Pick<Book, 'id' | 'access' | 'status'> }

async function loadChapter(bookId: string, chapterId: string): Promise<ChapterWithBook> {
  const chapter = await prisma.chapter.findFirst({
    where: { id: chapterId, bookId, book: { status: 'PUBLISHED' } },
    include: { book: { select: { id: true, access: true, status: true } } },
  })
  if (!chapter) throw new HttpError(404, 'That chapter is not on this shelf.')
  return chapter
}

async function userTierFor(req: Request) {
  if (!req.user) return 'OPEN' as const
  const rows = await prisma.entitlement.findMany({
    where: { userId: req.user.id },
    select: { tier: true, expiresAt: true },
  })
  return topTier(rows)
}

async function audioFor(chapter: ChapterWithBook, gate: { userTier: 'OPEN' | 'SCHOLAR' | 'PATRON'; isStaff: boolean }) {
  const allowed = canPlayChapter({
    isPreview: chapter.isPreview,
    bookAccess: chapter.book.access,
    userTier: gate.userTier,
    isStaff: gate.isStaff,
  })

  if (!allowed) {
    throw new HttpError(
      403,
      `${chapter.title} is part of the ${requiredTierLabel(chapter.book.access)}.`,
    )
  }

  if (!chapter.audioKey) throw new HttpError(404, 'This chapter has no audio yet.')
  if (!audioStorageConfigured()) {
    throw new HttpError(503, 'Audio storage is not configured yet.')
  }

  const { url, expiresIn } = await signAudioPlayback(chapter.audioKey)
  return {
    url,
    expiresIn,
    expiresAt: new Date(Date.now() + expiresIn * 1000).toISOString(),
    isPreview: chapter.isPreview,
  }
}

/** Public: free preview chapters and every chapter of an open-shelf work. */
export const catalogueAudioRoutes = Router()

catalogueAudioRoutes.get(
  '/books/:bookId/chapters/:chapterId/audio',
  asyncHandler(async (req, res) => {
    const chapter = await loadChapter(req.params.bookId ?? '', req.params.chapterId ?? '')
    res.set('Cache-Control', 'no-store')
    res.json(await audioFor(chapter, { userTier: 'OPEN', isStaff: false }))
  }),
)

/** Members: anything the listener's tier covers; staff can audition every chapter. */
export const libraryAudioRoutes = Router()

libraryAudioRoutes.get(
  '/books/:bookId/chapters/:chapterId/audio',
  requireAuth,
  asyncHandler(async (req, res) => {
    const chapter = await loadChapter(req.params.bookId ?? '', req.params.chapterId ?? '')
    const userTier = await userTierFor(req)
    res.set('Cache-Control', 'no-store')
    res.json(await audioFor(chapter, { userTier, isStaff: req.user!.role === 'STAFF' }))
  }),
)
