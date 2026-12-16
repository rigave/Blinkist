import { Link } from 'react-router-dom'

type LogoProps = {
  to?: string
  /** Set to false where space is tight and the product name is already implied. */
  showProduct?: boolean
}

/**
 * The house mark is MG World; Shruti is the archive it publishes. The lockup
 * keeps both names together so the product never appears unbranded.
 */
export function Logo({ to = '/', showProduct = true }: LogoProps) {
  return (
    <Link className="logo" to={to} aria-label="Shruti, an MG World archive — home">
      <img
        className="logo__image"
        src="/brand/mg-world.svg"
        alt="MG World"
        width={350}
        height={100}
        fetchPriority="high"
      />
      {showProduct && (
        <>
          <span className="logo__rule" aria-hidden="true" />
          <span className="logo__product">Shruti</span>
        </>
      )}
    </Link>
  )
}
