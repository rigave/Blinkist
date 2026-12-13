import {
  AccessTier,
  BookStatus,
  CoverTheme,
  CoverVariant,
  type Prisma,
} from '@prisma/client'
import { Router } from 'express'
import { bookFields, chapterRows, slugify } from '../book-input.js'
import { prisma } from '../db.js'
import { asyncHandler, HttpError, parseBody } from '../http.js'
import { requireAuth, requireStaff } from '../middleware/auth.js'
import { bookInputSchema } from '../schemas.js'
import { seedBooks, seedChapters } from '../seed-data.js'
import { serializeBook } from '../serializers.js'

export const adminRoutes = Router()

adminRoutes.use(requireAuth, requireStaff)

const variantMap: Record<string, CoverVariant> = {
  caste: CoverVariant.CASTE,
  speeches: CoverVariant.SPEECHES,
  visa: CoverVariant.VISA,
  atheist: CoverVariant.ATHEIST,
  custom: CoverVariant.CUSTOM,
}

const themeMap: Record<string, CoverTheme> = {
  violet: CoverTheme.VIOLET,
  cream: CoverTheme.CREAM,
  ink: CoverTheme.INK,
  periwinkle: CoverTheme.PERIWINKLE,
}

const accessMap: Record<string, AccessTier> = {
  Open: AccessTier.OPEN,
  Scholar: AccessTier.SCHOLAR,
  Patron: AccessTier.PATRON,
}

async function uniqueBookId(title: string) {
  const base = slugify(title) || 'untitled'
  let candidate = base
  let index = 2
  while (await prisma.book.findUnique({ where: { id: candidate }, select: { id: true } })) {
    candidate = `${base}-${index}`
    index += 1
  }
  return candidate
}

adminRoutes.get(
  '/analytics',
  asyncHandler(async (_req, res) => {
    const now = new Date()
    const since = new Date(now.getTime() - 13 * 24 * 60 * 60 * 1000)
    since.setUTCHours(0, 0, 0, 0)

    const [
      works,
      published,
      drafts,
      chapters,
      listeners,
      staff,
      saved,
      listening,
      activeSubscriptions,
      planGroups,
      revenue,
      tierGroups,
      topSavedGroups,
      topProgressGroups,
      recentPayments,
      signupRows,
    ] = await Promise.all([
      prisma.book.count(),
      prisma.book.count({ where: { status: 'PUBLISHED' } }),
      prisma.book.count({ where: { status: 'DRAFT' } }),
      prisma.chapter.aggregate({ _count: { _all: true }, _sum: { durationSec: true } }),
      prisma.user.count({ where: { role: 'LISTENER' } }),
      prisma.user.count({ where: { role: 'STAFF' } }),
      prisma.savedWork.count(),
      prisma.progress.findMany({ distinct: ['userId'], select: { userId: true } }),
      prisma.subscription.count({ where: { status: 'ACTIVE' } }),
      prisma.subscription.groupBy({
        by: ['plan'],
        where: { status: 'ACTIVE' },
        _count: { _all: true },
      }),
      prisma.subscription.aggregate({ where: { status: 'ACTIVE' }, _sum: { amountPaise: true } }),
      prisma.entitlement.groupBy({
        by: ['tier'],
        where: { OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
        _count: { _all: true },
      }),
      prisma.savedWork.groupBy({
        by: ['bookId'],
        _count: { _all: true },
        orderBy: { _count: { bookId: 'desc' } },
        take: 5,
      }),
      prisma.progress.groupBy({
        by: ['bookId'],
        _count: { _all: true },
        orderBy: { _count: { bookId: 'desc' } },
        take: 5,
      }),
      prisma.subscription.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: { user: { select: { email: true, name: true } } },
      }),
      prisma.user.findMany({
        where: { createdAt: { gte: since } },
        select: { createdAt: true },
      }),
    ])

    const bookIds = Array.from(
      new Set([...topSavedGroups.map((row) => row.bookId), ...topProgressGroups.map((row) => row.bookId)]),
    )
    const topBooks = bookIds.length
      ? await prisma.book.findMany({
          where: { id: { in: bookIds } },
          select: { id: true, title: true, author: true },
        })
      : []
    const titleById = new Map(topBooks.map((book) => [book.id, book]))

    const signupByDay = new Map<string, number>()
    for (const row of signupRows) {
      const day = row.createdAt.toISOString().slice(0, 10)
      signupByDay.set(day, (signupByDay.get(day) ?? 0) + 1)
    }
    const signups = Array.from({ length: 14 }, (_, index) => {
      const date = new Date(since.getTime() + index * 24 * 60 * 60 * 1000)
      const day = date.toISOString().slice(0, 10)
      return { date: day, count: signupByDay.get(day) ?? 0 }
    })

    res.json({
      generatedAt: now.toISOString(),
      catalogue: {
        works,
        published,
        drafts,
        chapters: chapters._count._all,
        listeningMinutes: Math.round((chapters._sum.durationSec ?? 0) / 60),
      },
      audience: {
        listeners,
        staff,
        activeListeners: listening.length,
        saves: saved,
      },
      billing: {
        activeSubscriptions,
        planValuePaise: revenue._sum.amountPaise ?? 0,
        currency: 'INR',
        plans: planGroups.map((row) => ({ plan: row.plan, count: row._count._all })),
        tiers: tierGroups.map((row) => ({ tier: row.tier, count: row._count._all })),
        recent: recentPayments.map((payment) => ({
          id: payment.id,
          plan: payment.plan,
          status: payment.status,
          amountPaise: payment.amountPaise,
          currency: payment.currency,
          createdAt: payment.createdAt.toISOString(),
          customer: payment.user.email,
        })),
      },
      topSaved: topSavedGroups.map((row) => ({
        bookId: row.bookId,
        title: titleById.get(row.bookId)?.title ?? row.bookId,
        author: titleById.get(row.bookId)?.author ?? '',
        count: row._count._all,
      })),
      topListening: topProgressGroups.map((row) => ({
        bookId: row.bookId,
        title: titleById.get(row.bookId)?.title ?? row.bookId,
        author: titleById.get(row.bookId)?.author ?? '',
        count: row._count._all,
      })),
      signups,
    })
  }),
)

adminRoutes.get(
  '/books',
  asyncHandler(async (_req, res) => {
    const books = await prisma.book.findMany({
      include: { chapters: true },
      orderBy: { addedAt: 'desc' },
    })
    res.json({ books: books.map(serializeBook) })
  }),
)

adminRoutes.post(
  '/books',
  asyncHandler(async (req, res) => {
    const input = parseBody(bookInputSchema, req.body)
    const id = await uniqueBookId(input.title)

    const book = await prisma.book.create({
      data: {
        id,
        ...bookFields(input),
        chapters: { createMany: { data: chapterRows(id, input) } },
      },
      include: { chapters: true },
    })

    res.status(201).json({ book: serializeBook(book) })
  }),
)

adminRoutes.put(
  '/books/:id',
  asyncHandler(async (req, res) => {
    const input = parseBody(bookInputSchema, req.body)
    const existing = await prisma.book.findUnique({ where: { id: req.params.id }, select: { id: true } })
    if (!existing) throw new HttpError(404, 'That work is not on this shelf.')

    const rows = chapterRows(existing.id, input)
    const keepIds = rows.map((row) => row.id)

    const book = await prisma.$transaction(async (tx) => {
      // Park current chapter numbers so a reorder cannot collide with the
      // unique [bookId, number] constraint while rows are upserted.
      await tx.chapter.updateMany({
        where: { bookId: existing.id },
        data: { number: { increment: 10000 } },
      })

      for (const row of rows) {
        await tx.chapter.upsert({
          where: { id: row.id },
          update: {
            number: row.number,
            title: row.title,
            durationSec: row.durationSec,
            isPreview: row.isPreview,
            audioKey: row.audioKey,
          },
          create: { ...row, bookId: existing.id },
        })
      }

      await tx.chapter.deleteMany({
        where: { bookId: existing.id, id: { notIn: keepIds } },
      })

      return tx.book.update({
        where: { id: existing.id },
        data: bookFields(input),
        include: { chapters: true },
      })
    })

    res.json({ book: serializeBook(book) })
  }),
)

adminRoutes.delete(
  '/books/:id',
  asyncHandler(async (req, res) => {
    const deleted = await prisma.book.deleteMany({ where: { id: req.params.id } })
    if (deleted.count === 0) throw new HttpError(404, 'That work is not on this shelf.')
    res.status(204).end()
  }),
)

adminRoutes.post(
  '/catalogue/reset',
  asyncHandler(async (_req, res) => {
    const rows: Prisma.BookCreateInput[] = seedBooks.map((book) => ({
      id: book.id,
      title: book.title,
      shortTitle: book.shortTitle,
      author: book.author,
      year: book.year,
      category: book.category,
      blurb: book.blurb,
      narrator: book.narrator,
      duration: book.duration,
      access: accessMap[book.access] ?? AccessTier.OPEN,
      status: BookStatus.PUBLISHED,
      coverVariant: variantMap[book.variant] ?? CoverVariant.CUSTOM,
      coverTheme: themeMap[book.coverTheme] ?? CoverTheme.VIOLET,
      hasAudio: book.hasAudio,
      addedAt: new Date(`${book.addedAt}T00:00:00.000Z`),
      chapters: { createMany: { data: seedChapters(book) } },
    }))

    const books = await prisma.$transaction(async (tx) => {
      await tx.book.deleteMany({})
      for (const row of rows) {
        await tx.book.create({ data: row })
      }
      return tx.book.findMany({ include: { chapters: true }, orderBy: { addedAt: 'desc' } })
    })

    res.json({ books: books.map(serializeBook) })
  }),
)
