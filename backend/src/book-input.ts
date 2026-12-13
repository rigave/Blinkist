import {
  AccessTier,
  BookStatus,
  CoverTheme,
  CoverVariant,
} from '@prisma/client'
import type { z } from 'zod'
import type { bookInputSchema } from './schemas.js'

type BookInput = z.infer<typeof bookInputSchema>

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

const statusMap: Record<string, BookStatus> = {
  Published: BookStatus.PUBLISHED,
  Draft: BookStatus.DRAFT,
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function chapterRows(bookId: string, input: BookInput) {
  return input.chapterList.map((chapter, index) => {
    const number = index + 1
    return {
      // Chapter ids are global primary keys, so scope them to the work.
      id: `${bookId}-chapter-${number}`,
      number,
      title: chapter.title.trim(),
      durationSec: chapter.durationSec,
      isPreview: chapter.isPreview,
      audioKey: chapter.audioKey?.trim() || null,
    }
  })
}

export function bookFields(input: BookInput) {
  return {
    title: input.title.trim(),
    shortTitle: (input.shortTitle?.trim() || input.title.trim()),
    author: input.author.trim(),
    year: input.year.trim(),
    category: input.category.trim(),
    blurb: input.blurb.trim(),
    narrator: input.narrator?.trim() || null,
    duration: input.duration?.trim() || null,
    access: accessMap[input.access] ?? AccessTier.OPEN,
    status: statusMap[input.status] ?? BookStatus.DRAFT,
    coverVariant: variantMap[input.variant ?? 'custom'] ?? CoverVariant.CUSTOM,
    coverTheme: themeMap[input.coverTheme ?? 'violet'] ?? CoverTheme.VIOLET,
    hasAudio: input.hasAudio,
    ...(input.addedAt ? { addedAt: new Date(`${input.addedAt}T00:00:00.000Z`) } : {}),
  }
}
