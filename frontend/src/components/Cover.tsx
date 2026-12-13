import type { CoverTheme, CoverVariant } from '../data/library'

type CoverProps = {
  variant: CoverVariant
  size?: 'xs' | 'sm' | 'md' | 'lg'
  className?: string
  title?: string
  author?: string
  theme?: CoverTheme
}

const coverTitles: Record<Exclude<CoverVariant, 'custom'>, string> = {
  caste: 'Annihilation of Caste',
  speeches: 'Speeches and Writings',
  visa: 'Waiting for a Visa',
  atheist: 'Why I Am an Atheist',
}

export function Cover({ variant, size = 'md', className = '', title, author, theme = 'violet' }: CoverProps) {
  if (variant === 'custom') {
    const displayTitle = title?.trim() || 'Untitled work'
    const displayAuthor = author?.trim() || 'Author to be credited'
    return (
      <div
        className={`cover cover--gen cover--gen-${theme} cover--${size} ${className}`}
        role="img"
        aria-label={`${displayTitle} cover`}
      >
        <span className="cover__series">Shruti editions</span>
        <span className={`cover__gen-title ${displayTitle.length > 28 ? 'cover__gen-title--long' : ''}`}>
          {displayTitle}
        </span>
        <span className="cover__gen-rule" aria-hidden="true" />
        <span className="cover__gen-author">{displayAuthor}</span>
      </div>
    )
  }

  return (
    <div
      className={`cover cover--${variant} cover--${size} ${className}`}
      role="img"
      aria-label={`${coverTitles[variant]} cover`}
    >
      {variant === 'caste' && (
        <>
          <span className="cover__series">The Ambedkar archive</span>
          <span className="cover__caste-word cover__caste-word--one">Anni</span>
          <span className="cover__caste-word cover__caste-word--two">hilation</span>
          <span className="cover__caste-word cover__caste-word--three">of caste</span>
          <span className="cover__rule" />
          <span className="cover__author">Dr. B. R. Ambedkar</span>
          <span className="cover__year">1936</span>
        </>
      )}

      {variant === 'speeches' && (
        <>
          <span className="cover__series">Selected in five parts</span>
          <span className="cover__sun" />
          <span className="cover__speech-word">Speeches</span>
          <span className="cover__speech-amp">&amp;</span>
          <span className="cover__speech-word cover__speech-word--lower">Writings</span>
          <span className="cover__speech-lines" aria-hidden="true" />
          <span className="cover__author">Dr. B. R. Ambedkar</span>
        </>
      )}

      {variant === 'visa' && (
        <>
          <span className="cover__series">A first-person record</span>
          <span className="cover__stamp cover__stamp--one">1935</span>
          <span className="cover__stamp cover__stamp--two">BOM</span>
          <span className="cover__visa-word">Waiting</span>
          <span className="cover__visa-word cover__visa-word--two">for a</span>
          <span className="cover__visa-word cover__visa-word--three">Visa</span>
          <span className="cover__author">Dr. B. R. Ambedkar</span>
        </>
      )}

      {variant === 'atheist' && (
        <>
          <span className="cover__series">A reasoned defence</span>
          <span className="cover__star" aria-hidden="true" />
          <span className="cover__atheist-word">Why</span>
          <span className="cover__atheist-word cover__atheist-word--two">I am an</span>
          <span className="cover__atheist-word cover__atheist-word--three">Atheist</span>
          <span className="cover__author">Dr. B. R. Ambedkar</span>
        </>
      )}
    </div>
  )
}
