import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { ArrowRight, Pause, Play, Volume2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Cover } from './Cover'
import { useLibrary } from '../context/LibraryContext'

const PREVIEW_SECONDS = 15

export function Hero() {
  const { publishedBooks } = useLibrary()
  const chapterCount = publishedBooks.reduce((total, book) => total + book.chapters, 0)
  const audioRef = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    const stopPreview = () => {
      audio.pause()
      audio.currentTime = 0
      setPlaying(false)
      setProgress(0)
    }

    const onTimeUpdate = () => {
      if (audio.currentTime >= PREVIEW_SECONDS) {
        stopPreview()
        return
      }
      setProgress(audio.currentTime / PREVIEW_SECONDS)
    }

    audio.addEventListener('timeupdate', onTimeUpdate)
    audio.addEventListener('ended', stopPreview)

    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate)
      audio.removeEventListener('ended', stopPreview)
    }
  }, [])

  const togglePreview = async () => {
    const audio = audioRef.current
    if (!audio) return

    if (playing) {
      audio.pause()
      setPlaying(false)
      return
    }

    try {
      if (audio.currentTime >= PREVIEW_SECONDS) {
        audio.currentTime = 0
      }
      await audio.play()
      setPlaying(true)
    } catch {
      setPlaying(false)
    }
  }

  return (
    <section className="hero" id="top">
      <div className="container hero__grid">
        <div className="hero__copy">
          <h1 className="hero__title">
            History,
            <br />
            worth <span className="hero__highlight">hearing.</span>
          </h1>

          <p className="hero__lede">
            The speeches and writings that shaped us, in fifteen-minute listens.
          </p>

          <div className="hero__actions">
            <Link className="button button--primary button--hero" to="/login">
              Start listening
              <ArrowRight size={18} strokeWidth={2.2} aria-hidden="true" />
            </Link>
            <a className="text-link" href="#library">
              Explore the archive
            </a>
          </div>

          <p className="hero__provenance">
            {publishedBooks.length} landmark {publishedBooks.length === 1 ? 'work' : 'works'}.
            {` ${chapterCount} chapters. One place to begin.`}
          </p>
        </div>

        <div className="hero-stage" aria-label="Preview the Shruti listening experience">
          <div className="hero-stage__ring" aria-hidden="true" />
          <div className="hero-stage__ticket">Archive 001</div>

          <div className="cover-float cover-float--left" aria-hidden="true">
            <Cover variant="caste" size="sm" />
          </div>
          <div className="cover-float cover-float--right" aria-hidden="true">
            <Cover variant="visa" size="xs" />
          </div>

          <article className="listen-card">
            <div className="listen-card__head">
              <span className="listen-card__live">
                <Volume2 size={14} strokeWidth={2.2} aria-hidden="true" />
                Now playing
              </span>
              <span className="listen-card__preview">15 sec preview</span>
            </div>

            <div className="listen-card__main">
              <Cover variant="atheist" size="md" />
              <div className="listen-card__details">
                <p className="listen-card__chapter">Chapter 01 of 06</p>
                <h2>Why I Am an Atheist</h2>
                <p className="listen-card__author">Dr. B. R. Ambedkar</p>
              </div>
            </div>

            <div className="listen-card__scrub">
              <div
                className="listen-card__bar"
                style={{ '--listen-progress': progress } as CSSProperties}
                aria-hidden="true"
              >
                <span />
              </div>
              <div className="listen-card__times">
                <span>0:{String(Math.floor(progress * PREVIEW_SECONDS)).padStart(2, '0')}</span>
                <span>0:{PREVIEW_SECONDS}</span>
              </div>
            </div>

            <div className="listen-card__controls">
              <button
                type="button"
                className="icon-button"
                aria-label={playing ? 'Pause preview' : 'Play preview'}
                aria-pressed={playing}
                onClick={togglePreview}
              >
                {playing ? <Pause size={19} fill="currentColor" /> : <Play size={19} fill="currentColor" />}
              </button>
              <div className="listen-card__wave" aria-hidden="true">
                <span />
                <span />
                <span />
                <span />
                <span />
                <span />
                <span />
                <span />
                <span />
                <span />
                <span />
                <span />
              </div>
              <span className="listen-card__speed">1.0×</span>
            </div>

            <audio ref={audioRef} src="/audio/why-i-am-an-atheist-preview.mp3" preload="metadata" />
          </article>

          <div className="hero-stage__caption">
            <span>Source text</span>
            <span>Narrated edition</span>
          </div>
        </div>
      </div>
    </section>
  )
}
