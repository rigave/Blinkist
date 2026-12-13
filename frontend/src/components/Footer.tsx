import { Logo } from './Logo'

const columns = [
  {
    title: 'Listen',
    links: ['The archive', 'Collections', 'New releases', 'Gift a membership'],
  },
  {
    title: 'Company',
    links: ['About Shruti', 'Editorial standards', 'Careers', 'Press'],
  },
  {
    title: 'Support',
    links: ['Help centre', 'Contact', 'Privacy', 'Terms'],
  },
]

export function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__grid">
        <div className="footer__brand">
          <Logo />
          <p>Powerful ideas, spoken plainly. A listening archive for history, speeches and teachings.</p>
          <p className="footer__payment">Secure payments by Razorpay</p>
        </div>

        {columns.map((column) => (
          <div className="footer__column" key={column.title}>
            <h3>{column.title}</h3>
            <ul>
              {column.links.map((link) => (
                <li key={link}>
                  <a href={link === 'The archive' ? '#library' : '#top'}>{link}</a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="container footer__bottom">
        <p>© 2026 Shruti</p>
        <p>Made for the curious.</p>
      </div>
    </footer>
  )
}
