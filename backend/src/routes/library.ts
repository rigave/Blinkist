import { Router } from 'express'
import { prisma } from '../db.js'
import { asyncHandler, HttpError, parseBody } from '../http.js'
import { requireAuth } from '../middleware/auth.js'
import { progressSchema } from '../schemas.js'

export const libraryRoutes = Router()

libraryRoutes.use(requireAuth)

libraryRoutes.get(
  '/',
  asyncHandler(async (req, res) => {
    const userId = req.user!.id
    const [savedWorks, progress] = await Promise.all([
      prisma.savedWork.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } }),
      prisma.progress.findMany({ where: { userId } }),
    ])

    const progressMap: Record<string, { chapterId: string; positionSec: number; updatedAt: number }> = {}
    for (const entry of progress) {
      progressMap[entry.bookId] = {
        chapterId: entry.chapterId,
        positionSec: entry.positionSec,
        updatedAt: entry.updatedAt.getTime(),
      }
    }

    res.json({ saved: savedWorks.map((entry) => entry.bookId), progress: progressMap })
  }),
)

libraryRoutes.put(
  '/saved/:bookId',
  asyncHandler(async (req, res) => {
    const book = await prisma.book.findFirst({
      where: { id: req.params.bookId, status: 'PUBLISHED' },
      select: { id: true },
    })
    if (!book) throw new HttpError(404, 'That work is not on the shelf.')

    await prisma.savedWork.upsert({
      where: { userId_bookId: { userId: req.user!.id, bookId: book.id } },
      update: {},
      create: { userId: req.user!.id, bookId: book.id },
    })
    res.status(204).end()
  }),
)

libraryRoutes.delete(
  '/saved/:bookId',
  asyncHandler(async (req, res) => {
    await prisma.savedWork.deleteMany({
      where: { userId: req.user!.id, bookId: req.params.bookId },
    })
    res.status(204).end()
  }),
)

libraryRoutes.put(
  '/progress/:bookId',
  asyncHandler(async (req, res) => {
    const body = parseBody(progressSchema, req.body)
    const chapter = await prisma.chapter.findFirst({
      where: { id: body.chapterId, book: { id: req.params.bookId, status: 'PUBLISHED' } },
      select: { id: true, bookId: true },
    })
    if (!chapter) throw new HttpError(404, 'That chapter is not part of this work.')

    await prisma.progress.upsert({
      where: { userId_bookId: { userId: req.user!.id, bookId: chapter.bookId } },
      update: { chapterId: chapter.id, positionSec: body.positionSec },
      create: {
        userId: req.user!.id,
        bookId: chapter.bookId,
        chapterId: chapter.id,
        positionSec: body.positionSec,
      },
    })
    res.status(204).end()
  }),
)

libraryRoutes.delete(
  '/progress/:bookId',
  asyncHandler(async (req, res) => {
    await prisma.progress.deleteMany({
      where: { userId: req.user!.id, bookId: req.params.bookId },
    })
    res.status(204).end()
  }),
)
