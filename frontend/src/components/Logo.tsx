import { Link } from 'react-router-dom'

type LogoProps = {
  light?: boolean
  to?: string
}

export function Logo({ light = false, to = '/' }: LogoProps) {
  return (
    <Link className={`logo ${light ? 'logo--light' : ''}`} to={to} aria-label="Shruti home">
      <svg className="logo__mark" viewBox="0 0 44 44" aria-hidden="true">
        <rect width="44" height="44" rx="13" className="logo__plate" />
        <path
          d="M10.5 25.2a11.5 11.5 0 0 1 23 0"
          fill="none"
          className="logo__arc"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <rect x="8.5" y="25" width="5.8" height="10" rx="2.2" className="logo__ear" />
        <rect x="29.7" y="25" width="5.8" height="10" rx="2.2" className="logo__ear" />
        <circle cx="22" cy="17" r="2.8" className="logo__dot" />
      </svg>
      <span className="logo__word">Shruti</span>
    </Link>
  )
}
