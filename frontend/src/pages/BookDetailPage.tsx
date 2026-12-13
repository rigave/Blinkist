import { useMemo, useRef, useState, type SyntheticEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Bookmark, Headphones, LockKeyhole, Pause, Play } from 'lucide-react'
import { useLibrary } from '../context/LibraryContext'
import { useListening } from '../context/ListeningContext'
import { useBilling } from '../context/BillingContext'
import { Cover } from '../components/Cover'
import {
  bookChapters,
  formatChapterLength,
  PREVIEW_CHAPTERS,
  type Chapter,
} from '../data/library'

const PREVIEW_SECONDS = 15
const PREVIEW_AUDIO = '/audio/why-i-am-an-atheist-preview.mp3'

function clock(seconds: number) {
  const total = Math.max(0, Math.round(seconds))
  const mins = Math.floor(total / 60)
  const secs = String(total % 60).padStart(2, '0')
  return `${mins}:${secs}`
}

export function BookDetailPage() {
  const { id } = useParams()
  const { publishedBooks } = useLibrary()
  const { isSaved, toggleSave, progressFor, recordProgress } = useListening()
  const { canAccess } = useBilling()

  const book = useMemo(() => publishedBooks.find((item) => item.id === id), [publishedBooks, id])
  const chapters = useMemo(() => (book ? bookChapters(book) : []), [book])
  const resume = book ? progressFor(book.id) : undefined

  const audioRef = useRef<HTMLAudioElement>(null)
  const lastCommit = useRef(-1)
  const [activeChapterId, setActiveChapterId] = useState<string | null>(null)
  const [playing, setPlaying] = useState(false)
  const [position, setPosition] = useState(0)
  const [lockedChapter, setLockedChapter] = useState<Chapter | null>(null)

  const activeChapter = chapters.find((chapter) => chapter.id === activeChapterId) ?? null

  if (!book) {
    return (
      <div className="app-page book-page">
        <Link className="book-back" to="/app/explore">
          <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" />
          Explore the archive
        </Link>
        <div className="book-missing">
          <h1>This work is not on the shelf.</h1>
          <p>It may have been unpublished or removed from the catalogue.</p>
          <Link className="button button--primary" to="/app/explore">
            Browse the archive
          </Link>
        </div>
      </div>
    )
  }

  const saved = isSaved(book.id)
  const totalSeconds = chapters.reduce((sum, chapter) => sum + chapter.durationSec, 0)
  const listenTime = book.duration || (totalSeconds ? formatChapterLength(totalSeconds) : 'Not listed')
  const openAccess = book.access === 'Open'
  const fullAccess = canAccess(book.access)
  const requiredPlan = book.access === 'Patron' ? 'Patron plan' : 'Scholar plan'
  const canPlay = (chapter: Chapter) => Boolean(chapter.isPreview) || fullAccess
  const resumeChapter = chapters.find(
    (chapter) => chapter.id === resume?.chapterId && canPlay(chapter),
  )
  const hasResume = Boolean(resumeChapter && resume && resume.positionSec > 0 && resume.positionSec < PREVIEW_SECONDS)

  const loadChapter = async (chapter: Chapter, startAt = 0) => {
    if (!canPlay(chapter)) {
      setLockedChapter(chapter)
      setPlaying(false)
      audioRef.current?.pause()
      return
    }

    const audio = audioRef.current
    setLockedChapter(null)
    setActiveChapterId(chapter.id)
    setPosition(startAt)
    lastCommit.current = Math.floor(startAt)
    if (!audio) return

    audio.currentTime = startAt
    try {
      await audio.play()
      setPlaying(true)
    } catch {
      setPlaying(false)
    }
  }

  const resumeListening = () => {
    if (!hasResume && resumeChapter) {
      void loadChapter(resumeChapter, 0)
      return
    }
    if (resumeChapter && resume) {
      void loadChapter(resumeChapter, resume.positionSec)
      return
    }
    const first = chapters.find((chapter) => canPlay(chapter)) ?? chapters[0]
    if (first) void loadChapter(first, 0)
  }

  const togglePlay = async () => {
    const audio = audioRef.current
    if (!audio) return
    if (!activeChapterId) {
      resumeListening()
      return
    }
    if (playing) {
      audio.pause()
      setPlaying(false)
      return
    }
    try {
      await audio.play()
      setPlaying(true)
    } catch {
      setPlaying(false)
    }
  }

  const toggleChapter = (chapter: Chapter) => {
    if (!canPlay(chapter)) {
      setLockedChapter(chapter)
      setPlaying(false)
      audioRef.current?.pause()
      return
    }
    if (chapter.id === activeChapterId) {
      void togglePlay()
      return
    }
    void loadChapter(chapter, 0)
  }

  const onTimeUpdate = (event: SyntheticEvent<HTMLAudioElement>) => {
    const audio = event.currentTarget
    const next = Math.min(audio.currentTime, PREVIEW_SECONDS)
    setPosition(next)

    if (activeChapterId) {
      const whole = Math.floor(next)
      if (whole !== lastCommit.current) {
        lastCommit.current = whole
        recordProgress(book.id, activeChapterId, next)
      }
    }

    if (audio.currentTime >= PREVIEW_SECONDS) {
      audio.pause()
      audio.currentTime = PREVIEW_SECONDS
      setPlaying(false)
    }
  }

  const onPause = (event: SyntheticEvent<HTMLAudioElement>) => {
    setPlaying(false)
    if (activeChapterId) {
      recordProgress(book.id, activeChapterId, Math.min(event.currentTarget.currentTime, PREVIEW_SECONDS))
    }
  }

  const scrub = (value: number) => {
    const audio = audioRef.current
    if (!audio) return
    audio.currentTime = value
    setPosition(value)
    if (activeChapterId) recordProgress(book.id, activeChapterId, value)
  }

  const startLabel = hasResume && resumeChapter
    ? `Resume: ${resumeChapter.title}`
    : 'Start listening'

  return (
    <div className="app-page book-page">
      <Link className="book-back" to="/app/explore">
        <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" />
        Explore the archive
      </Link>

      <div className="book-hero">
        <div className="book-hero__cover">
          <Cover variant={book.variant} size="lg" title={book.title} author={book.author} theme={book.coverTheme} />
        </div>

        <div className="book-hero__copy">
          <p className="book-hero__kicker">
            {book.category}
            {book.year ? `, ${book.year}` : ''}
          </p>
          <h1>{book.title}</h1>
          <p className="book-hero__byline">{book.author}</p>
          <p className="book-hero__blurb">{book.blurb}</p>

          <dl className="book-facts">
            <div>
              <dt>Chapters</dt>
              <dd>{chapters.length}</dd>
            </div>
            <div>
              <dt>Listen time</dt>
              <dd>{listenTime}</dd>
            </div>
            <div>
              <dt>Narrated by</dt>
              <dd>{book.narrator || 'Shruti narration'}</dd>
            </div>
            <div>
              <dt>Access</dt>
              <dd>{book.access || 'Open'}</dd>
            </div>
          </dl>

          <div className="book-actions">
            <button type="button" className="button button--primary" onClick={resumeListening}>
              <Play size={17} strokeWidth={2.2} fill="currentColor" aria-hidden="true" />
              {startLabel}
            </button>            <button
              type="button"
              className={`button button--outline book-save ${saved ? 'book-save--on' : ''}`}
              aria-pressed={saved}
              onClick={() => toggleSave(book.id)}
            >
              <Bookmark size={17} strokeWidth={2} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
              {saved ? 'Saved to your library' : 'Save for later'}
            </button>
          </div>

          <p className="book-note">
            <Headphones size={15} strokeWidth={2} aria-hidden="true" />
            Previews stream a shared 15-second sample. Full chapter audio arrives once the archive’s audio storage is
            connected.
          </p>
        </div>
      </div>

      {activeChapter && (
        <section className="book-player" aria-label="Preview player">
          <div className="book-player__head">
            <div>
              <p className="book-player__label">Now playing: 15-second sample</p>
              <h2>{activeChapter.title}</h2>
            </div>
            <button
              type="button"
              className="book-player__toggle"
              onClick={togglePlay}
              aria-label={playing ? 'Pause preview' : 'Play preview'}
            >
              {playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
            </button>
          </div>
          <div className="book-player__track">
            <input
              type="range"
              min={0}
              max={PREVIEW_SECONDS}
              step={0.1}
              value={position}
              aria-label="Preview position"
              onChange={(event) => scrub(Number(event.target.value))}
            />
            <span className="book-player__time">
              {clock(position)} / {clock(PREVIEW_SECONDS)}
            </span>
          </div>
        </section>
      )}

      {lockedChapter && (
        <div className="book-locked" role="status">
          <LockKeyhole size={18} strokeWidth={1.9} aria-hidden="true" />
          <div>
            <strong>{lockedChapter.title} is part of the full edition.</strong>
            <p>
              The free preview covers the first {Math.min(PREVIEW_CHAPTERS, chapters.length)} chapters.
              Membership opens every chapter of this work.
            </p>
          </div>
          <button type="button" className="text-link" onClick={() => setLockedChapter(null)}>
            Got it
          </button>
          <Link className="text-link" to="/app/membership">
            See plans
          </Link>
        </div>
      )}

      <section className="app-section" aria-labelledby="chapter-title">
        <div className="app-section__head book-chapters__head">
          <h2 id="chapter-title">Chapters</h2>
          <span className="book-chapters__note">
            {openAccess || fullAccess
              ? 'Every chapter open'
              : `First ${Math.min(PREVIEW_CHAPTERS, chapters.length)} free`}
          </span>
        </div>

        <ol className="chapter-list">
          {chapters.map((chapter) => {
            const isActive = chapter.id === activeChapterId
            const isLocked = !canPlay(chapter)
            return (
              <li key={chapter.id} className={`book-chapter ${isActive ? 'book-chapter--active' : ''}`}>
                <span className="book-chapter__number">{String(chapter.number).padStart(2, '0')}</span>
                <span className="book-chapter__body">
                  <strong>{chapter.title}</strong>
                  <small>{formatChapterLength(chapter.durationSec)}</small>
                </span>
                <span className={`book-chapter__state ${isLocked ? 'book-chapter__state--locked' : ''}`}>
                  {isLocked ? requiredPlan : chapter.isPreview ? 'Free preview' : 'Open access'}
                </span>
                <button
                  type="button"
                  className="book-chapter__action"
                  onClick={() => toggleChapter(chapter)}
                  aria-label={
                    isLocked
                      ? `Preview details for ${chapter.title}`
                      : `${isActive && playing ? 'Pause' : 'Play'} ${chapter.title}`
                  }
                >
                  {isLocked ? (
                    <LockKeyhole size={16} strokeWidth={1.9} aria-hidden="true" />
                  ) : isActive && playing ? (
                    <Pause size={16} fill="currentColor" aria-hidden="true" />
                  ) : (
                    <Play size={16} fill="currentColor" aria-hidden="true" />
                  )}
                </button>
              </li>
            )
          })}
        </ol>
      </section>

      <audio ref={audioRef} src={PREVIEW_AUDIO} preload="metadata" onTimeUpdate={onTimeUpdate} onPause={onPause} />
    </div>
  )
}
