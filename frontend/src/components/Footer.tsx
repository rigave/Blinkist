import { Link } from 'react-router-dom'
import { Logo } from './Logo'

type FooterLink = { label: string; to?: string; href?: string; mailto?: string }

const columns: { title: string; links: FooterLink[] }[] = [
  {
    title: 'Listen',
    links: [
      { label: 'The archive', href: '#library' },
      { label: 'How it works', href: '#how' },
      { label: 'Membership', href: '#pricing' },
      { label: 'Today’s free listen', to: '/app/today' },
    ],
  },
  {
    title: 'Account',
    links: [
      { label: 'Sign in', to: '/login' },
      { label: 'My library', to: '/app/library' },
      { label: 'Settings', to: '/app/settings' },
      { label: 'Help & support', to: '/app/help' },
    ],
  },
  {
    title: 'MG World',
    links: [
      { label: 'Privacy Policy', to: '/privacy' },
      { label: 'Terms of Use', to: '/terms' },
      { label: 'Talk to us', mailto: 'mailto:rigave200@gmail.com' },
    ],
  },
]

function FooterLinkItem({ link }: { link: FooterLink }) {
  if (link.to) {
    return <Link to={link.to}>{link.label}</Link>
  }
  if (link.mailto) {
    return <a href={link.mailto}>{link.label}</a>
  }
  return <a href={link.href ?? '#top'}>{link.label}</a>
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__grid">
        <div className="footer__brand">
          <Logo />
          <p>
            Shruti is an MG World listening archive — the speeches, essays and testimonies of Dr B. R. Ambedkar,
            read aloud in fifteen-minute chapters.
          </p>
          <p className="footer__payment">Secure payments by Razorpay</p>
        </div>

        {columns.map((column) => (
          <div className="footer__column" key={column.title}>
            <h3>{column.title}</h3>
            <ul>
              {column.links.map((link) => (
                <li key={link.label}>
                  <FooterLinkItem link={link} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="container footer__bottom">
        <p>© 2026 MG World · Shruti</p>
        <p>Made for the curious.</p>
      </div>
    </footer>
  )
}
