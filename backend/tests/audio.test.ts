import assert from 'node:assert/strict'
import { test } from 'node:test'
import { canPlayChapter, requiredTierLabel, topTier } from '../src/audio-access.js'
import { audioExtensionFor, buildAudioKey, isAudioKey } from '../src/storage/audio-keys.js'

test('previews and open-shelf works need no membership', () => {
  assert.equal(
    canPlayChapter({ isPreview: true, bookAccess: 'PATRON', userTier: 'OPEN', isStaff: false }),
    true,
  )
  assert.equal(
    canPlayChapter({ isPreview: false, bookAccess: 'OPEN', userTier: 'OPEN', isStaff: false }),
    true,
  )
})

test('membership tiers gate the paid chapters', () => {
  assert.equal(
    canPlayChapter({ isPreview: false, bookAccess: 'SCHOLAR', userTier: 'OPEN', isStaff: false }),
    false,
  )
  assert.equal(
    canPlayChapter({ isPreview: false, bookAccess: 'SCHOLAR', userTier: 'SCHOLAR', isStaff: false }),
    true,
  )
  // Scholar must not open a Patron work, but Patron covers Scholar.
  assert.equal(
    canPlayChapter({ isPreview: false, bookAccess: 'PATRON', userTier: 'SCHOLAR', isStaff: false }),
    false,
  )
  assert.equal(
    canPlayChapter({ isPreview: false, bookAccess: 'SCHOLAR', userTier: 'PATRON', isStaff: false }),
    true,
  )
  assert.equal(
    canPlayChapter({ isPreview: false, bookAccess: 'PATRON', userTier: 'OPEN', isStaff: true }),
    true,
  )
  assert.equal(requiredTierLabel('PATRON'), 'Patron plan')
})

test('topTier ignores expired entitlements', () => {
  const now = new Date('2026-01-01T00:00:00.000Z')
  assert.equal(topTier([], now), 'OPEN')
  assert.equal(topTier([{ tier: 'SCHOLAR', expiresAt: null }], now), 'SCHOLAR')
  assert.equal(
    topTier([{ tier: 'PATRON', expiresAt: new Date('2025-12-01T00:00:00.000Z') }], now),
    'OPEN',
  )
  assert.equal(
    topTier(
      [
        { tier: 'SCHOLAR', expiresAt: null },
        { tier: 'PATRON', expiresAt: new Date('2026-06-01T00:00:00.000Z') },
      ],
      now,
    ),
    'PATRON',
  )
})

test('audio keys are generated server-side and stay inside the audio prefix', () => {
  const key = buildAudioKey('Annihilation of Caste', 'audio/mpeg')
  assert.match(key, /^books\/annihilation-of-caste\/[a-z0-9-]+\.mp3$/)
  assert.equal(isAudioKey(key), true)
  assert.equal(isAudioKey('books/../secrets/keys.mp3'), false)
  assert.equal(isAudioKey('other/prefix/chapter.mp3'), false)
  assert.notEqual(buildAudioKey('drafts', 'audio/mpeg'), key)
})

test('only supported audio types and sane limits are accepted', () => {
  assert.equal(audioExtensionFor('audio/mpeg'), 'mp3')
  assert.equal(audioExtensionFor('Audio/MP4'), 'm4a')
  assert.equal(audioExtensionFor('text/html'), null)
  assert.throws(() => buildAudioKey('drafts', 'application/octet-stream'))
})
