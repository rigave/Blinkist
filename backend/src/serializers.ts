import type { AccessTier, Book, Chapter, CoverTheme, CoverVariant, Role } from '@prisma/client'

const variantLabels: Record<CoverVariant, 'caste' | 'speeches' | 'visa' | 'atheist' | 'custom'> = {
  CASTE: 'caste',
  SPEECHES: 'speeches',
  VISA: 'visa',
  ATHEIST: 'atheist',
  CUSTOM: 'custom',
}

const themeLabels: Record<CoverTheme, 'violet' | 'cream' | 'ink' | 'periwinkle'> = {
  VIOLET: 'violet',
  CREAM: 'cream',
  INK: 'ink',
  PERIWINKLE: 'periwinkle',
}

const accessLabels: Record<AccessTier, 'Open' | 'Scholar' | 'Patron'> = {
  OPEN: 'Open',
  SCHOLAR: 'Scholar',
  PATRON: 'Patron',
}

export function serializeChapter(chapter: Chapter) {
  return {
    id: chapter.id,
    number: chapter.number,
    title: chapter.title,
    durationSec: chapter.durationSec,
    isPreview: chapter.isPreview,
    ...(chapter.audioKey ? { audioKey: chapter.audioKey } : {}),
  }
}

export function serializeBook(book: Book & { chapters: Chapter[] }) {
  const chapters = [...book.chapters].sort((a, b) => a.number - b.number)
  return {
    id: book.id,
    title: book.title,
    shortTitle: book.shortTitle,
    author: book.author,
    year: book.year,
    category: book.category,
    chapters: chapters.length,
    chapterList: chapters.map(serializeChapter),
    variant: variantLabels[book.coverVariant],
    blurb: book.blurb,
    coverTheme: themeLabels[book.coverTheme],
    narrator: book.narrator ?? undefined,
    duration: book.duration ?? undefined,
    access: accessLabels[book.access],
    status: book.status === 'PUBLISHED' ? 'Published' : 'Draft',
    addedAt: book.addedAt.toISOString().slice(0, 10),
    hasAudio: book.hasAudio,
  }
}

export function serializeUser(user: { name: string; email: string; role: Role }) {
  return {
    name: user.name,
    email: user.email,
    provider: 'email' as const,
    role: user.role,
  }
}

export { accessLabels, themeLabels, variantLabels }
