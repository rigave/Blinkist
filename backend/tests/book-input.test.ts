import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bookFields, chapterRows, slugify } from '../src/book-input.js'
import { bookInputSchema } from '../src/schemas.js'
import { seedBooks, seedChapters } from '../src/seed-data.js'

const input = bookInputSchema.parse({
  title: '  The Untouchables  ',
  author: 'Dr. B. R. Ambedkar',
  year: '1948',
  category: 'Caste & society',
  blurb: 'Who were the untouchables?',
  narrator: 'Shruti narration',
  access: 'Scholar',
  status: 'Published',
  coverTheme: 'ink',
  variant: 'custom',
  hasAudio: true,
  addedAt: '2026-05-01',
  chapterList: [
    { id: 'editor-id-a', title: 'Who were the untouchables?', durationSec: 1080, isPreview: true },
    { id: 'editor-id-b', title: 'The problem of the frontier', durationSec: 1320, isPreview: false },
    { title: 'A note on method', durationSec: 0, isPreview: false },
  ],
})

test('slugify produces stable URL ids', () => {
  assert.equal(slugify('Speeches & Writings'), 'speeches-and-writings')
  assert.equal(slugify('  Why I Am an Atheist!  '), 'why-i-am-an-atheist')
  assert.equal(slugify('—'), '')
})

test('chapterRows scopes global ids to the work and renumbers them', () => {
  const rows = chapterRows('the-untouchables', input)
  assert.deepEqual(
    rows.map((row) => row.id),
    ['the-untouchables-chapter-1', 'the-untouchables-chapter-2', 'the-untouchables-chapter-3'],
  )
  assert.deepEqual(
    rows.map((row) => row.number),
    [1, 2, 3],
  )
  assert.equal(rows[0]?.title, 'Who were the untouchables?')
  assert.equal(rows[2]?.durationSec, 0)
  assert.deepEqual(
    rows.map((row) => row.isPreview),
    [true, false, false],
  )
})

test('bookFields maps editor labels to Prisma enums', () => {
  const fields = bookFields(input)
  assert.equal(fields.title, 'The Untouchables')
  assert.equal(fields.access, 'SCHOLAR')
  assert.equal(fields.status, 'PUBLISHED')
  assert.equal(fields.coverVariant, 'CUSTOM')
  assert.equal(fields.coverTheme, 'INK')
  assert.equal(fields.addedAt?.toISOString(), '2026-05-01T00:00:00.000Z')
})

test('book validation rejects a work without chapters', () => {
  const result = bookInputSchema.safeParse({ ...input, chapterList: [] })
  assert.equal(result.success, false)
})

test('seed chapters mirror the frontend preview rule', () => {
  const atheist = seedBooks.find((book) => book.id === 'why-i-am-an-atheist')
  assert.ok(atheist)
  const chapters = seedChapters(atheist)
  assert.equal(chapters.length, 6)
  assert.equal(chapters.filter((chapter) => chapter.isPreview).length, 3)
  assert.equal(
    chapters.reduce((total, chapter) => total + chapter.durationSec, 0),
    74 * 60,
  )
})
