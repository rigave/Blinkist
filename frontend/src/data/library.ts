export type CoverVariant = 'caste' | 'speeches' | 'visa' | 'atheist' | 'custom'

export type CoverTheme = 'violet' | 'cream' | 'ink' | 'periwinkle'

export type BookStatus = 'Published' | 'Draft'

export type AccessTier = 'Open' | 'Scholar' | 'Patron'

export type Chapter = {
  id: string
  number: number
  title: string
  durationSec: number
  isPreview?: boolean
  audioKey?: string
}

export type LibraryBook = {
  id: string
  title: string
  shortTitle: string
  author: string
  year: string
  category: string
  chapters: number
  chapterList?: Chapter[]
  variant: CoverVariant
  blurb: string
  coverTheme?: CoverTheme
  narrator?: string
  duration?: string
  access?: AccessTier
  status?: BookStatus
  addedAt?: string
  hasAudio?: boolean
}

export const PREVIEW_CHAPTERS = 3

const numberWords = [
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
  'twenty',
]

export function parseDuration(value?: string) {
  if (!value) return 0
  const hours = /(\d+)\s*h/i.exec(value)
  const minutes = /(\d+)\s*m/i.exec(value)
  return (hours ? Number(hours[1]) * 3600 : 0) + (minutes ? Number(minutes[1]) * 60 : 0)
}

export function formatChapterLength(durationSec: number) {
  if (!durationSec) return 'Preview'
  const minutes = Math.round(durationSec / 60)
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return `${hours}h ${rest}m`
}

/** Chapters for a work: explicit ones from the editor, or a generated list from the count. */
export function bookChapters(book: LibraryBook): Chapter[] {
  if (book.chapterList?.length) return book.chapterList

  const perChapter = book.chapters > 0 ? Math.round(parseDuration(book.duration) / book.chapters) : 0

  return Array.from({ length: book.chapters }, (_, index) => ({
    id: `${book.id}-chapter-${index + 1}`,
    number: index + 1,
    title: `Chapter ${numberWords[index] ?? index + 1}`,
    durationSec: perChapter,
    isPreview: index < PREVIEW_CHAPTERS,
  }))
}

export const coverThemes: { id: CoverTheme; label: string; swatch: string; ink: string }[] = [
  { id: 'violet', label: 'Slate violet', swatch: '#5d4bc4', ink: '#F7F5FB' },
  { id: 'cream', label: 'Banana cream', swatch: '#FFE74C', ink: '#312F2F' },
  { id: 'ink', label: 'Graphite ink', swatch: '#312F2F', ink: '#F7F5FB' },
  { id: 'periwinkle', label: 'Periwinkle', swatch: '#957FEF', ink: '#211F1F' },
]

export const accessTiers: AccessTier[] = ['Open', 'Scholar', 'Patron']

export const seedBooks: LibraryBook[] = [
  {
    id: 'annihilation-of-caste',
    title: 'Annihilation of Caste',
    shortTitle: 'Annihilation of Caste',
    author: 'Dr. B. R. Ambedkar',
    year: '1936',
    category: 'Caste & society',
    chapters: 8,
    variant: 'caste',
    coverTheme: 'violet',
    narrator: 'Shruti narration',
    duration: '2h 48m',
    access: 'Open',
    status: 'Published',
    addedAt: '2026-01-12',
    hasAudio: true,
    blurb: 'The text that turned a private argument into a public reckoning.',
  },
  {
    id: 'speeches-and-writings',
    title: 'Speeches & Writings',
    shortTitle: 'Speeches & Writings',
    author: 'Dr. B. R. Ambedkar',
    year: '1918–56',
    category: 'Speeches',
    chapters: 5,
    variant: 'speeches',
    coverTheme: 'ink',
    narrator: 'Shruti narration',
    duration: '1h 52m',
    access: 'Scholar',
    status: 'Published',
    addedAt: '2026-02-03',
    hasAudio: true,
    blurb: 'A landmark selection from a life spent arguing for dignity.',
  },
  {
    id: 'waiting-for-a-visa',
    title: 'Waiting for a Visa',
    shortTitle: 'Waiting for a Visa',
    author: 'Dr. B. R. Ambedkar',
    year: '1935–36',
    category: 'Memoir',
    chapters: 6,
    variant: 'visa',
    coverTheme: 'cream',
    narrator: 'Shruti narration',
    duration: '1h 36m',
    access: 'Scholar',
    status: 'Published',
    addedAt: '2026-03-18',
    hasAudio: true,
    blurb: 'A first-person record of exclusion, endurance and belonging.',
  },
  {
    id: 'why-i-am-an-atheist',
    title: 'Why I Am an Atheist',
    shortTitle: 'Why I Am an Atheist',
    author: 'Dr. B. R. Ambedkar',
    year: '1935',
    category: 'Philosophy',
    chapters: 6,
    variant: 'atheist',
    coverTheme: 'cream',
    narrator: 'Shruti narration',
    duration: '1h 14m',
    access: 'Open',
    status: 'Published',
    addedAt: '2026-04-09',
    hasAudio: true,
    blurb: 'A reasoned defence of thinking for oneself, written with clarity.',
  },
]

/** Backwards-compatible alias for the original catalogue. */
export const books = seedBooks

export const categories = ['All', ...Array.from(new Set(seedBooks.map((book) => book.category)))]

export const chapterCount = seedBooks.reduce((total, book) => total + book.chapters, 0)

export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function uniqueBookId(title: string, existing: LibraryBook[]) {
  const base = slugify(title) || 'untitled'
  let candidate = base
  let index = 2
  while (existing.some((book) => book.id === candidate)) {
    candidate = `${base}-${index}`
    index += 1
  }
  return candidate
}
