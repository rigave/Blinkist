import 'dotenv/config'
import {
  AccessTier,
  BookStatus,
  CoverTheme,
  CoverVariant,
  PrismaClient,
} from '@prisma/client'
import bcrypt from 'bcryptjs'
import { seedBooks, seedChapters } from '../src/seed-data.js'

const prisma = new PrismaClient()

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

async function main() {
  const email = (process.env.SEED_STAFF_EMAIL ?? 'admin@shruti.app').toLowerCase()
  const password = process.env.SEED_STAFF_PASSWORD ?? 'change-me-now'
  const passwordHash = await bcrypt.hash(password, 12)

  await prisma.user.upsert({
    where: { email },
    update: { passwordHash, role: 'STAFF' },
    create: { email, passwordHash, name: 'Shruti Staff', role: 'STAFF' },
  })

  for (const book of seedBooks) {
    const fields = {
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
    }

    await prisma.book.upsert({
      where: { id: book.id },
      update: {
        ...fields,
        chapters: {
          deleteMany: { id: { notIn: seedChapters(book).map((chapter) => chapter.id) } },
        },
      },
      create: {
        id: book.id,
        ...fields,
        chapters: { createMany: { data: seedChapters(book) } },
      },
    })

    for (const chapter of seedChapters(book)) {
      await prisma.chapter.upsert({
        where: { id: chapter.id },
        update: {
          number: chapter.number,
          title: chapter.title,
          durationSec: chapter.durationSec,
          isPreview: chapter.isPreview,
        },
        create: { ...chapter, bookId: book.id },
      })
    }
  }

  console.log(`Seeded ${seedBooks.length} works and staff account ${email}.`)
}

main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
