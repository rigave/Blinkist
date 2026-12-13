import { Router } from 'express'
import { prisma } from '../db.js'
import { asyncHandler, HttpError } from '../http.js'
import { serializeBook } from '../serializers.js'

export const catalogueRoutes = Router()

catalogueRoutes.get(
  '/books',
  asyncHandler(async (req, res) => {
    const category = typeof req.query.category === 'string' && req.query.category !== 'All' ? req.query.category : undefined
    const books = await prisma.book.findMany({
      where: { status: 'PUBLISHED', ...(category ? { category } : {}) },
      include: { chapters: true },
      orderBy: { addedAt: 'desc' },
    })
    res.json({ books: books.map(serializeBook) })
  }),
)

catalogueRoutes.get(
  '/books/:id',
  asyncHandler(async (req, res) => {
    const book = await prisma.book.findFirst({
      where: { id: req.params.id, status: 'PUBLISHED' },
      include: { chapters: true },
    })
    if (!book) throw new HttpError(404, 'That work is not on the shelf.')
    res.json({ book: serializeBook(book) })
  }),
)
