import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { ArrowRight, Headphones, LockKeyhole, Pause, Play } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Cover } from '../components/Cover'

const PREVIEW_SECONDS = 15

const chapters = [
  'Chapter one',
  'Chapter two',
  'Chapter three',
  'Chapter four',
  'Chapter five',
  'Chapter six',
]

export function TodayPage() {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    const onTimeUpdate = () => {
      if (audio.currentTime >= PREVIEW_SECONDS) {
        audio.pause()
        audio.currentTime = 0
        setPlaying(false)
        setProgress(0)
        return
      }
      setProgress(audio.currentTime / PREVIEW_SECONDS)
    }

    audio.addEventListener('timeupdate', onTimeUpdate)
    return () => audio.removeEventListener('timeupdate', onTimeUpdate)
  }, [])

  const togglePlay = async () => {
    const audio = audioRef.current
    if (!audio) return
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

  return (
    <div className="app-page">
      <header className="app-page__head app-page__head--row">
        <div>
          <h1>Today’s free listen</h1>
          <p>A new chapter opens every day. This one is open to everyone.</p>
        </div>
        <span className="app-pill">Free today</span>
      </header>

      <section className="today-feature" aria-labelledby="today-book-title">
        <div className="today-feature__cover">
          <Cover variant="atheist" size="lg" />
        </div>

        <div className="today-feature__copy">
          <h2 id="today-book-title">Why I Am an Atheist</h2>
          <p className="today-feature__author">Dr. B. R. Ambedkar</p>
          <p className="today-feature__dek">
            A reasoned defence of thinking for oneself, written with startling clarity. Begin with the first
            chapter and follow the argument at your own pace.
          </p>
          <div className="today-feature__meta">
            <span>6 chapters</span>
            <span>1935</span>
            <span>Free preview</span>
          </div>
          <Link className="text-link" to="/#pricing">
            Compare memberships
          </Link>
        </div>

        <div className="today-player">
          <div className="today-player__head">
            <span>
              <Headphones size={15} strokeWidth={2} aria-hidden="true" />
              15 second preview
            </span>
            <span>01 / 06</span>
          </div>

          <div
            className="today-player__bar"
            style={{ '--today-progress': progress } as CSSProperties}
            aria-hidden="true"
          >
            <span />
          </div>

          <div className="today-player__controls">
            <button
              type="button"
              className="icon-button"
              aria-label={playing ? 'Pause preview' : 'Play preview'}
              aria-pressed={playing}
              onClick={togglePlay}
            >
              {playing ? <Pause size={19} fill="currentColor" /> : <Play size={19} fill="currentColor" />}
            </button>
            <div className="today-player__copy">
              <strong>Chapter one</strong>
              <span>Dr. B. R. Ambedkar</span>
            </div>
            <span className="today-player__speed">1.0×</span>
          </div>
          <audio ref={audioRef} src="/audio/why-i-am-an-atheist-preview.mp3" preload="metadata" />
        </div>
      </section>

      <section className="app-section" aria-labelledby="chapters-title">
        <div className="app-section__head">
          <h2 id="chapters-title">Inside this work</h2>
          <Link className="app-text-link" to="/app/explore?q=Why%20I%20Am%20an%20Atheist">
            About the archive
          </Link>
        </div>

        <ol className="chapter-list">
          {chapters.map((chapter, index) => (
            <li className={`chapter-row ${index === 0 ? 'chapter-row--open' : ''}`} key={chapter}>
              <span className="chapter-row__number">{String(index + 1).padStart(2, '0')}</span>
              <span className="chapter-row__title">{chapter}</span>
              <span className="chapter-row__state">
                {index === 0 ? (
                  'Open now'
                ) : (
                  <>
                    <LockKeyhole size={14} strokeWidth={2} aria-hidden="true" />
                    With membership
                  </>
                )}
              </span>
              {index === 0 && (
                <Link className="chapter-row__action" to="/app/library" aria-label="Open chapter one">
                  <ArrowRight size={17} strokeWidth={2} aria-hidden="true" />
                </Link>
              )}
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
