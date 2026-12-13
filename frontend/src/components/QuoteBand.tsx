export function QuoteBand() {
  return (
    <section className="quote-band" aria-labelledby="quote-heading">
      <div className="container quote-band__grid">
        <div className="quote-band__mark" aria-hidden="true">
          <span />
          <span />
        </div>

        <div>
          <h2 className="visually-hidden" id="quote-heading">
            From the archive
          </h2>
          <blockquote>
            “Caste is not a physical object like a wall of bricks. Caste is a notion; it is a state of the mind.”
          </blockquote>
          <p className="quote-band__source">
            Dr. B. R. Ambedkar
            <span>Annihilation of Caste, 1936</span>
          </p>
        </div>

        <div className="quote-band__aside">
          <p>An archive is not a museum. It is a set of tools for the present.</p>
          <a className="text-link text-link--light" href="#library">
            Read the collection
          </a>
        </div>
      </div>
    </section>
  )
}
