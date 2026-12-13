export type SeedBook = {
  id: string
  title: string
  shortTitle: string
  author: string
  year: string
  category: string
  chapters: number
  variant: 'caste' | 'speeches' | 'visa' | 'atheist' | 'custom'
  coverTheme: 'violet' | 'cream' | 'ink' | 'periwinkle'
  narrator: string
  duration: string
  access: 'Open' | 'Scholar' | 'Patron'
  blurb: string
  addedAt: string
  hasAudio: boolean
}

export const seedBooks: SeedBook[] = [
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
    blurb: 'The text that turned a private argument into a public reckoning.',
    addedAt: '2026-01-12',
    hasAudio: true,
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
    blurb: 'A landmark selection from a life spent arguing for dignity.',
    addedAt: '2026-02-03',
    hasAudio: true,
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
    blurb: 'A first-person record of exclusion, endurance and belonging.',
    addedAt: '2026-03-18',
    hasAudio: true,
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
    blurb: 'A reasoned defence of thinking for oneself, written with clarity.',
    addedAt: '2026-04-09',
    hasAudio: true,
  },
]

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

function parseDuration(value: string) {
  const hours = /(\d+)\s*h/i.exec(value)
  const minutes = /(\d+)\s*m/i.exec(value)
  return (hours ? Number(hours[1]) * 3600 : 0) + (minutes ? Number(minutes[1]) * 60 : 0)
}

export function seedChapters(book: SeedBook) {
  const perChapter = Math.round(parseDuration(book.duration) / book.chapters)
  return Array.from({ length: book.chapters }, (_, index) => ({
    id: `${book.id}-chapter-${index + 1}`,
    number: index + 1,
    title: `Chapter ${numberWords[index] ?? index + 1}`,
    durationSec: perChapter,
    isPreview: index < 3,
  }))
}
