import { type FormEvent, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Headphones,
  ImagePlus,
  LoaderCircle,
  Plus,
  Save,
  Sparkles,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react'
import { useLibrary, type BookDraft } from '../../context/LibraryContext'
import { api, apiEnabled, ApiError, audioContentTypeFor, uploadAudioFile } from '../../lib/api'
import { Cover } from '../../components/Cover'
import {
  accessTiers,
  bookChapters,
  coverThemes,
  PREVIEW_CHAPTERS,
  slugify,
  type AccessTier,
  type BookStatus,
  type Chapter,
  type CoverTheme,
  type CoverVariant,
} from '../../data/library'

type Errors = Partial<Record<'title' | 'author' | 'category' | 'chapters', string>>

type ChapterDraft = {
  key: string
  title: string
  minutes: string
  isPreview: boolean
  audioKey: string
  audioName: string
  uploadPct: number | null
  uploadError: string
}

const accessCopy: Record<AccessTier, string> = {
  Open: 'Free preview chapters for every listener.',
  Scholar: 'Included with the monthly and yearly plans.',
  Patron: 'Included with the annual patron plan.',
}

export function BookEditorPage() {
  const { id } = useParams()
  const { books, syncing, catalogueReady } = useLibrary()
  const editing = useMemo(() => books.find((book) => book.id === id), [books, id])

  if (!catalogueReady || (id && !editing && syncing)) {
    return (
      <div className="app-page admin-page">
        <div className="app-empty admin-empty" role="status">
          <LoaderCircle className="spin" size={30} strokeWidth={1.5} aria-hidden="true" />
          <h2>Opening the catalogue…</h2>
          <p>Fetching shelves and works from the archive API.</p>
        </div>
      </div>
    )
  }

  if (id && !editing) {
    return (
      <div className="app-page admin-page">
        <div className="app-empty admin-empty">
          <AlertCircle size={30} strokeWidth={1.5} aria-hidden="true" />
          <h2>That work is not on this shelf.</h2>
          <p>It may have been removed. Return to the catalogue to choose another.</p>
          <Link className="button button--primary" to="/admin/books">
            Back to all books
          </Link>
        </div>
      </div>
    )
  }

  return <BookEditorForm key={editing?.id ?? 'new'} />
}

function BookEditorForm() {
  const { id } = useParams()
  const { books, categories, addBook, updateBook } = useLibrary()
  const navigate = useNavigate()

  const editing = useMemo(() => books.find((book) => book.id === id), [books, id])
  const isEdit = Boolean(id)
  const existingCategories = categories.filter((category) => category !== 'All')

  const initialCategory = editing?.category ?? existingCategories[0] ?? ''

  const [title, setTitle] = useState(editing?.title ?? '')
  const [shortTitle, setShortTitle] = useState(editing?.shortTitle ?? '')
  const [author, setAuthor] = useState(editing?.author ?? 'Dr. B. R. Ambedkar')
  const [year, setYear] = useState(editing?.year ?? '')
  const [categoryChoice, setCategoryChoice] = useState(initialCategory)
  const [newCategory, setNewCategory] = useState('')
  const [chapterDrafts, setChapterDrafts] = useState<ChapterDraft[]>(() => {
    if (editing) {
      return bookChapters(editing).map((chapter, index) => ({
        key: chapter.id || `chapter-${index + 1}`,
        title: chapter.title,
        minutes: chapter.durationSec ? String(Math.round(chapter.durationSec / 60)) : '',
        isPreview: Boolean(chapter.isPreview),
        audioKey: chapter.audioKey ?? '',
        audioName: '',
        uploadPct: null,
        uploadError: '',
      }))
    }
    return [
      {
        key: 'chapter-1',
        title: 'Chapter one',
        minutes: '',
        isPreview: true,
        audioKey: '',
        audioName: '',
        uploadPct: null,
        uploadError: '',
      },
    ]
  })
  const chapterSeed = useRef(1)
  const [blurb, setBlurb] = useState(editing?.blurb ?? '')
  const [narrator, setNarrator] = useState(editing?.narrator ?? 'Shruti narration')
  const [duration, setDuration] = useState(editing?.duration ?? '')
  const [access, setAccess] = useState<AccessTier>(editing?.access ?? 'Scholar')
  const [status, setStatus] = useState<BookStatus>(editing?.status ?? 'Draft')
  const [theme, setTheme] = useState<CoverTheme>(editing?.coverTheme ?? 'violet')
  const [variant, setVariant] = useState<CoverVariant>(editing?.variant ?? 'custom')
  const [hasAudio, setHasAudio] = useState(editing?.hasAudio ?? false)
  const [storageReady, setStorageReady] = useState<boolean | null>(null)
  const [storageMaxMb, setStorageMaxMb] = useState(200)
  const [errors, setErrors] = useState<Errors>({})
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')

  const uploadEnabled = apiEnabled && storageReady !== false

  useEffect(() => {
    if (!apiEnabled) {
      setStorageReady(false)
      return
    }
    let alive = true
    api.uploads
      .status()
      .then((status) => {
        if (!alive) return
        setStorageReady(status.configured)
        setStorageMaxMb(Math.round(status.maxBytes / (1024 * 1024)))
      })
      .catch(() => {
        if (alive) setStorageReady(false)
      })
    return () => {
      alive = false
    }
  }, [])

  const patchChapter = (rowKey: string, patch: Partial<ChapterDraft>) => {
    setChapterDrafts((rows) => rows.map((row) => (row.key === rowKey ? { ...row, ...patch } : row)))
  }

  const uploadChapterAudio = async (row: ChapterDraft, file: File) => {
    const contentType = audioContentTypeFor(file.name)
    if (!contentType) {
      patchChapter(row.key, { uploadError: 'Use an MP3, M4A, AAC, WAV, OGG or WebM file.' })
      return
    }
    if (file.size > storageMaxMb * 1024 * 1024) {
      patchChapter(row.key, { uploadError: `Keep chapter audio under ${storageMaxMb} MB.` })
      return
    }

    const previous = row.audioKey
    patchChapter(row.key, { uploadPct: 0, uploadError: '', audioName: file.name })

    try {
      const ticket = await api.uploads.ticket({
        fileName: file.name,
        contentType,
        size: file.size,
        bookId: editing?.id ?? (slugify(title) || undefined),
      })
      await uploadAudioFile(ticket, file, contentType, (percent) =>
        patchChapter(row.key, { uploadPct: percent }),
      )
      patchChapter(row.key, { audioKey: ticket.key, uploadPct: null, uploadError: '' })
      if (previous && previous !== ticket.key) {
        void api.uploads.remove(previous).catch(() => undefined)
      }
      setHasAudio(true)
    } catch (caught) {
      patchChapter(row.key, {
        uploadPct: null,
        uploadError: caught instanceof ApiError ? caught.message : 'The audio upload failed.',
      })
    }
  }

  const removeChapterAudio = (row: ChapterDraft) => {
    if (row.audioKey) void api.uploads.remove(row.audioKey).catch(() => undefined)
    patchChapter(row.key, { audioKey: '', audioName: '', uploadError: '' })
    setHasAudio(chapterDrafts.some((item) => item.key !== row.key && Boolean(item.audioKey)))
  }

  const uploading = chapterDrafts.some((row) => row.uploadPct !== null)

  const isCustomCover = variant === 'custom'
  const resolvedCategory =
    categoryChoice === '__new__' ? newCategory.trim() : categoryChoice.trim()

  const validate = (): Errors => {
    const next: Errors = {}
    if (!title.trim()) next.title = 'Give the work a title.'
    if (!author.trim()) next.author = 'Credit an author or speaker.'
    if (!resolvedCategory) next.category = 'Choose a shelf or create a new one.'
    if (chapterDrafts.length === 0) {
      next.chapters = 'Add at least one chapter.'
    } else if (chapterDrafts.some((row) => !row.title.trim())) {
      next.chapters = 'Give every chapter a title.'
    }
    return next
  }

  const submit = async (nextStatus: BookStatus) => {
    const found = validate()
    setErrors(found)
    if (Object.keys(found).length > 0) {
      const first = document.querySelector<HTMLElement>('.admin-field--error input, .admin-field--error select')
      first?.focus()
      return
    }

    const chapterList: Chapter[] = chapterDrafts.map((row, index) => ({
      id: `${slugify(row.title.trim()) || 'chapter'}-${index + 1}`,
      number: index + 1,
      title: row.title.trim(),
      durationSec: Math.max(0, Math.round(Number(row.minutes) || 0) * 60),
      isPreview: row.isPreview,
      ...(row.audioKey ? { audioKey: row.audioKey } : {}),
    }))

    const draft: BookDraft = {
      title: title.trim(),
      shortTitle: (shortTitle.trim() || title.trim()),
      author: author.trim(),
      year: year.trim(),
      category: resolvedCategory,
      chapters: chapterList.length,
      chapterList,
      blurb: blurb.trim(),
      narrator: narrator.trim(),
      duration: duration.trim(),
      access,
      status: nextStatus,
      coverTheme: theme,
      variant,
      hasAudio: hasAudio || chapterDrafts.some((row) => Boolean(row.audioKey)),
      addedAt: editing?.addedAt,
    }

    setSaving(true)
    setSaveError('')

    try {
      if (isEdit && editing) {
        await updateBook(editing.id, draft)
        navigate('/admin/books', { state: { message: `“${draft.title}” was updated.` } })
        return
      }

      await addBook(draft)
      navigate('/admin/books', {
        state: {
          message:
            nextStatus === 'Published'
              ? `“${draft.title}” was added and published.`
              : `“${draft.title}” was saved as a draft.`,
        },
      })
    } catch (caught) {
      setSaveError(caught instanceof ApiError ? caught.message : 'The work could not be saved. Try again.')
    } finally {
      setSaving(false)
    }
  }

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    void submit(status)
  }

  return (
    <div className="app-page admin-page">
      <Link className="admin-back" to="/admin/books">
        <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" />
        All books
      </Link>

      <header className="admin-page__head admin-page__head--editor">
        <div>
          <div className="admin-heading-row">
            <h1>{isEdit ? 'Refine this work.' : 'Add a work to the archive.'}</h1>
            <span className={`admin-status admin-status--${status.toLowerCase()}`}>{status}</span>
          </div>
          <p>Only the essentials. You can return to any field before publishing.</p>
        </div>
      </header>

      <form className="admin-editor" onSubmit={onSubmit} autoComplete="off" noValidate>
        <div className="admin-editor__main">
          <section className="admin-card" aria-labelledby="details-title">
            <div className="admin-card__head">
              <span className="admin-card__index">01</span>
              <div>
                <h2 id="details-title">Work details</h2>
                <p>What listeners will see on the shelf.</p>
              </div>
            </div>

            <div className="admin-grid">
              <label className={`admin-field admin-field--wide ${errors.title ? 'admin-field--error' : ''}`}>
                <span>Title</span>
                <input
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="e.g. The Annihilation of Caste"
                  aria-invalid={Boolean(errors.title)}
                />
                {errors.title && <small className="admin-error">{errors.title}</small>}
              </label>

              <label className="admin-field">
                <span>Short title</span>
                <input
                  value={shortTitle}
                  onChange={(event) => setShortTitle(event.target.value)}
                  placeholder="Shown in tight spaces"
                />
              </label>

              <label className={`admin-field ${errors.author ? 'admin-field--error' : ''}`}>
                <span>Author or speaker</span>
                <input
                  value={author}
                  onChange={(event) => setAuthor(event.target.value)}
                  placeholder="Who is speaking?"
                  aria-invalid={Boolean(errors.author)}
                />
                {errors.author && <small className="admin-error">{errors.author}</small>}
              </label>

              <label className="admin-field">
                <span>Year or period</span>
                <input
                  value={year}
                  onChange={(event) => setYear(event.target.value)}
                  placeholder="1936 or 1918–56"
                />
              </label>

              <label className={`admin-field ${errors.category ? 'admin-field--error' : ''}`}>
                <span>Shelf</span>
                <select
                  value={categoryChoice}
                  onChange={(event) => setCategoryChoice(event.target.value)}
                  aria-invalid={Boolean(errors.category)}
                >
                  {existingCategories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                  <option value="__new__">+ Create a new shelf</option>
                </select>
                {errors.category && <small className="admin-error">{errors.category}</small>}
              </label>

              {categoryChoice === '__new__' && (
                <label className="admin-field">
                  <span>New shelf name</span>
                  <input
                    value={newCategory}
                    onChange={(event) => setNewCategory(event.target.value)}
                    placeholder="e.g. Constitution"
                  />
                </label>
              )}

              <label className="admin-field admin-field--wide">
                <span>Description</span>
                <textarea
                  rows={3}
                  value={blurb}
                  onChange={(event) => setBlurb(event.target.value)}
                  placeholder="One or two lines on why this work belongs in the archive."
                />
              </label>
            </div>
          </section>

          <section className="admin-card" aria-labelledby="cover-title">
            <div className="admin-card__head">
              <span className="admin-card__index">02</span>
              <div>
                <h2 id="cover-title">Cover</h2>
                <p>{isCustomCover ? 'Choose a theme for the generated edition.' : 'This work keeps its original cover.'}</p>
              </div>
            </div>

            {isCustomCover ? (
              <div className="admin-theme-row" role="group" aria-label="Cover theme">
                {coverThemes.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    className={`admin-theme ${theme === option.id ? 'admin-theme--active' : ''}`}
                    aria-pressed={theme === option.id}
                    onClick={() => setTheme(option.id)}
                  >
                    <span
                      className="admin-theme__swatch"
                      style={{ background: option.swatch, color: option.ink }}
                      aria-hidden="true"
                    >
                      Aa
                    </span>
                    <span>{option.label}</span>
                    {theme === option.id && <Check size={14} strokeWidth={2.4} aria-hidden="true" />}
                  </button>
                ))}
              </div>
            ) : (
              <div className="admin-cover-switch">
                <div>
                  <h3>Original edition</h3>
                  <p>This seeded work uses its bespoke cover. Switch to a generated cover only if you are replacing it.</p>
                </div>
                <button
                  type="button"
                  className="button button--outline button--small"
                  onClick={() => setVariant('custom')}
                >
                  <ImagePlus size={15} strokeWidth={2} aria-hidden="true" />
                  Use a new cover
                </button>
              </div>
            )}
          </section>

          <section className="admin-card" aria-labelledby="chapters-title">
            <div className="admin-card__head">
              <span className="admin-card__index">03</span>
              <div>
                <h2 id="chapters-title">Chapters & narration</h2>
                <p>List the chapters, their length and what stays free.</p>
              </div>
            </div>

            <div className="admin-grid">
              <label className="admin-field">
                <span>Narrator</span>
                <input
                  value={narrator}
                  onChange={(event) => setNarrator(event.target.value)}
                  placeholder="Shruti narration"
                />
              </label>

              <label className="admin-field">
                <span>Total duration</span>
                <input
                  value={duration}
                  onChange={(event) => setDuration(event.target.value)}
                  placeholder="1h 14m"
                />
              </label>

              <div className={`admin-field admin-field--wide ${errors.chapters ? 'admin-field--error' : ''}`}>
                <span>Chapters</span>
                <div className="admin-chapter-list">
                  {chapterDrafts.map((row, index) => (
                    <div className="admin-chapter" key={row.key}>
                      <span className="admin-chapter__number">{String(index + 1).padStart(2, '0')}</span>
                      <input
                        className="admin-chapter__title"
                        value={row.title}
                        aria-label={`Chapter ${index + 1} title`}
                        placeholder="Chapter title"
                        onChange={(event) =>
                          setChapterDrafts((rows) =>
                            rows.map((item) =>
                              item.key === row.key ? { ...item, title: event.target.value } : item,
                            ),
                          )
                        }
                      />
                      <input
                        className="admin-chapter__time"
                        type="number"
                        min={0}
                        inputMode="numeric"
                        value={row.minutes}
                        aria-label={`Chapter ${index + 1} minutes`}
                        placeholder="min"
                        onChange={(event) =>
                          setChapterDrafts((rows) =>
                            rows.map((item) =>
                              item.key === row.key ? { ...item, minutes: event.target.value } : item,
                            ),
                          )
                        }
                      />
                      <label className="admin-chapter__preview">
                        <input
                          type="checkbox"
                          checked={row.isPreview}
                          onChange={(event) =>
                            setChapterDrafts((rows) =>
                              rows.map((item) =>
                                item.key === row.key ? { ...item, isPreview: event.target.checked } : item,
                              ),
                            )
                          }
                        />
                        Free preview
                      </label>
                      <button
                        type="button"
                        className="admin-chapter__remove"
                        aria-label={`Remove chapter ${index + 1}`}
                        onClick={() => setChapterDrafts((rows) => rows.filter((item) => item.key !== row.key))}
                      >
                        <Trash2 size={14} strokeWidth={2} aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  className="admin-add-chapter"
                  onClick={() => {
                    chapterSeed.current += 1
                    setChapterDrafts((rows) => [
                      ...rows,
                      {
                        key: `chapter-new-${chapterSeed.current}`,
                        title: `Chapter ${rows.length + 1}`,
                        minutes: '',
                        isPreview: rows.length < PREVIEW_CHAPTERS,
                        audioKey: '',
                        audioName: '',
                        uploadPct: null,
                        uploadError: '',
                      },
                    ])
                  }}
                >
                  <Plus size={14} strokeWidth={2.2} aria-hidden="true" />
                  Add chapter
                </button>
                {errors.chapters && <small className="admin-error">{errors.chapters}</small>}
                <small className="admin-hint">
                  The chapter count follows this list. Free previews open the work; the rest need membership.
                </small>
              </div>

              <div className="admin-field admin-field--wide">
                <span>Chapter audio</span>
                <ul className="admin-audio-list">
                  {chapterDrafts.map((row, index) => {
                    const ready = Boolean(row.audioKey)
                    return (
                      <li key={row.key} className={`admin-audio-row ${ready ? 'admin-audio-row--ready' : ''}`}>
                        <span className="admin-audio-row__number">{String(index + 1).padStart(2, '0')}</span>
                        <span className="admin-audio-row__body">
                          <strong>{row.title || `Chapter ${index + 1}`}</strong>
                          <small>
                            {row.uploadPct !== null
                              ? `Uploading ${row.uploadPct}%`
                              : ready
                                ? row.audioName || 'Audio attached'
                                : 'No audio yet'}
                          </small>
                        </span>
                        <label
                          className={`admin-audio-row__pick ${
                            !uploadEnabled || row.uploadPct !== null ? 'admin-audio-row__pick--off' : ''
                          }`}
                        >
                          <input
                            type="file"
                            accept=".mp3,.m4a,.aac,.wav,.ogg,.webm,audio/*"
                            disabled={!uploadEnabled || row.uploadPct !== null}
                            onChange={(event) => {
                              const file = event.target.files?.[0]
                              event.target.value = ''
                              if (file) void uploadChapterAudio(row, file)
                            }}
                          />
                          {row.uploadPct !== null ? (
                            <LoaderCircle className="spin" size={14} strokeWidth={2} aria-hidden="true" />
                          ) : (
                            <UploadCloud size={14} strokeWidth={2} aria-hidden="true" />
                          )}
                          {ready ? 'Replace' : 'Upload'}
                        </label>
                        {ready && (
                          <button
                            type="button"
                            className="admin-audio-row__remove"
                            aria-label={`Remove audio for chapter ${index + 1}`}
                            onClick={() => removeChapterAudio(row)}
                          >
                            <X size={14} strokeWidth={2} aria-hidden="true" />
                          </button>
                        )}
                        {row.uploadError && <small className="admin-audio-row__error">{row.uploadError}</small>}
                      </li>
                    )
                  })}
                </ul>
                <small className="admin-hint">
                  {!apiEnabled
                    ? 'Set VITE_API_URL to upload narration to Cloudflare R2.'
                    : storageReady === false
                      ? 'Audio storage is not connected yet. Add the R2 settings on the server to enable uploads.'
                      : `MP3, M4A, AAC, WAV or OGG up to ${storageMaxMb} MB per chapter. Files go straight to Cloudflare R2; the API only stores the key.`}
                </small>
              </div>
            </div>
          </section>

          <section className="admin-card" aria-labelledby="access-title">
            <div className="admin-card__head">
              <span className="admin-card__index">04</span>
              <div>
                <h2 id="access-title">Access & visibility</h2>
                <p>Who can listen, and whether it appears on the shelf.</p>
              </div>
            </div>

            <div className="admin-access-row" role="group" aria-label="Access tier">
              {accessTiers.map((tier) => (
                <button
                  key={tier}
                  type="button"
                  className={`admin-access-option ${access === tier ? 'admin-access-option--active' : ''}`}
                  aria-pressed={access === tier}
                  onClick={() => setAccess(tier)}
                >
                  <span className="admin-access-option__top">
                    <strong>{tier}</strong>
                    {access === tier && <Check size={15} strokeWidth={2.4} aria-hidden="true" />}
                  </span>
                  <span>{accessCopy[tier]}</span>
                </button>
              ))}
            </div>

            <div className="admin-status-row">
              <div>
                <h3>Publishing status</h3>
                <p>Drafts stay out of the public archive.</p>
              </div>
              <div className="admin-segmented" role="group" aria-label="Publishing status">
                {(['Draft', 'Published'] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    className={status === option ? 'admin-segmented--active' : ''}
                    aria-pressed={status === option}
                    onClick={() => setStatus(option)}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>
          </section>
        </div>

        <aside className="admin-editor__aside">
          <div className="admin-preview">
            <p className="admin-preview__label">Shelf preview</p>
            <div className="admin-preview__cover">
              <Cover
                variant={variant}
                size="md"
                title={title || 'Untitled work'}
                author={author || 'Author'}
                theme={theme}
              />
            </div>
            <h2>{title || 'Untitled work'}</h2>
            <p className="admin-preview__author">{author || 'Author to be credited'}</p>
            <div className="admin-preview__meta">
              <span>{resolvedCategory || 'No shelf yet'}</span>
              <span>
                {chapterDrafts.length} {chapterDrafts.length === 1 ? 'chapter' : 'chapters'}
              </span>
              <span>{access}</span>
            </div>
            <p className="admin-preview__blurb">
              {blurb || 'A short description will appear here once you write it.'}
            </p>
            <div className="admin-preview__audio">
              <Headphones size={15} strokeWidth={2} aria-hidden="true" />
              {hasAudio || chapterDrafts.some((row) => row.audioKey) ? 'Audio attached' : 'No audio yet'}
            </div>
          </div>

          <div className="admin-editor__actions">
            {saveError && (
              <p className="admin-save-error" role="alert">
                <AlertCircle size={15} strokeWidth={2} aria-hidden="true" />
                {saveError}
              </p>
            )}
            <button className="button button--primary admin-save" type="submit" disabled={saving || uploading}>
              {saving ? (
                <LoaderCircle className="spin" size={17} strokeWidth={2} aria-hidden="true" />
              ) : (
                <Save size={17} strokeWidth={2} aria-hidden="true" />
              )}
              {uploading
                ? 'Uploading audio…'
                : saving
                  ? 'Saving…'
                  : isEdit
                    ? 'Save changes'
                    : status === 'Published'
                      ? 'Publish work'
                      : 'Save work'}
            </button>
            {!isEdit && (
              <button
                className="button button--outline admin-save"
                type="button"
                disabled={saving || uploading}
                onClick={() => {
                  setStatus('Draft')
                  void submit('Draft')
                }}
              >
                Save as draft
              </button>
            )}
            <Link className="admin-cancel" to="/admin/books">
              Cancel
            </Link>
          </div>

          <p className="admin-preview__note">
            <Sparkles size={14} strokeWidth={1.9} aria-hidden="true" />
            {apiEnabled
              ? storageReady
                ? 'Saved to the archive API. Chapter audio uploads to Cloudflare R2.'
                : 'Saved to the archive API. Add the R2 settings on the server to upload audio.'
              : 'Saved to this browser for now. Set VITE_API_URL to write to the archive API.'}
          </p>
        </aside>
      </form>
    </div>
  )
}

