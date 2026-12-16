import { type ReactNode, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Mail } from 'lucide-react'
import { Logo } from '../components/Logo'

const CONTACT_EMAIL = 'rigave200@gmail.com'
const EFFECTIVE_DATE = '16 December 2026'

function usePageTitle(title: string) {
  useEffect(() => {
    const previous = document.title
    document.title = `${title} — Shruti · MG World`
    return () => {
      document.title = previous
    }
  }, [title])
}

type LegalPageProps = {
  title: string
  lede: string
  children: ReactNode
}

function LegalPage({ title, lede, children }: LegalPageProps) {
  usePageTitle(title)

  return (
    <div className="legal-page">
      <header className="legal-page__header">
        <div className="container legal-page__bar">
          <Logo />
          <Link className="auth-back" to="/">
            <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" />
            Back to home
          </Link>
        </div>
      </header>

      <main className="container legal-page__main" id="main">
        <p className="legal-page__eyebrow">MG World · Shruti</p>
        <h1>{title}</h1>
        <p className="legal-page__lede">{lede}</p>
        <p className="legal-page__updated">Effective {EFFECTIVE_DATE}</p>

        <div className="legal-page__body">{children}</div>

        <div className="legal-page__contact">
          <Mail size={18} strokeWidth={1.8} aria-hidden="true" />
          <p>
            Questions about this page? Write to{' '}
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
          </p>
        </div>

        <nav className="legal-page__links" aria-label="Legal">
          <Link to="/privacy">Privacy Policy</Link>
          <Link to="/terms">Terms of Use</Link>
          <Link to="/">Back to the archive</Link>
        </nav>
      </main>

      <footer className="legal-page__footer">
        <div className="container legal-page__footer-row">
          <p>© 2026 MG World · Shruti</p>
          <p>Made for the curious.</p>
        </div>
      </footer>
    </div>
  )
}

export function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      lede="Shruti is a listening archive published by MG World. This page explains, in plain language, what we collect when you listen, why we need it, and how you can get it back or have it deleted."
    >
      <h2>1. Who we are</h2>
      <p>
        Shruti (“the archive”) is a product of MG World (“we”, “us”). For the purposes of data protection law,
        MG World is the controller of the personal data described here. You can reach us at{' '}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>

      <h2>2. What we collect</h2>
      <ul>
        <li>
          <strong>Account details.</strong> Your name, email address and password. Passwords are stored only as
          one-way hashes; nobody at MG World can read them.
        </li>
        <li>
          <strong>Listening activity.</strong> The works you save, the chapters you open, your playback position
          and which chapters you finish. This is what lets a listen resume on another device.
        </li>
        <li>
          <strong>Membership details.</strong> The plan you bought, its access tier, start and expiry dates, and the
          Razorpay order and payment identifiers for each transaction.
        </li>
        <li>
          <strong>Technical records.</strong> Ordinary server logs — IP address, browser user agent, request time and
          response status — kept to keep the service secure and to diagnose faults.
        </li>
        <li>
          <strong>Messages you send us.</strong> Whatever you include when you email support, including the address
          you write from.
        </li>
      </ul>
      <p>
        We do <strong>not</strong> collect card numbers, CVV codes or UPI credentials. Payment details are entered on
        Razorpay’s checkout and never reach our servers.
      </p>

      <h2>3. How we use it</h2>
      <ul>
        <li>To create and secure your account, and to sign you in.</li>
        <li>To remember where you stopped and to show your library on any device.</li>
        <li>To check whether a chapter is included in your plan and to issue the short-lived audio links that play it.</li>
        <li>To process membership payments and keep the accounting records the law requires.</li>
        <li>To answer your questions and to fix faults.</li>
        <li>To detect abuse, such as attempts to bypass the paywall or to copy the narration in bulk.</li>
      </ul>

      <h2>4. What we do not do</h2>
      <p>
        We do not sell your personal data, we do not run advertising or third-party tracking pixels, and we do not
        use your listening history to build an advertising profile. There are no newsletter sign-ups hiding in the
        checkout.
      </p>

      <h2>5. Who else processes it</h2>
      <p>
        We use a small number of service providers, each of which only receives what its job requires:
      </p>
      <ul>
        <li><strong>Vercel</strong> — serves this website and records standard access logs.</li>
        <li><strong>Render</strong> — runs the archive’s API and keeps its runtime logs.</li>
        <li><strong>Neon</strong> — hosts the PostgreSQL database that stores accounts, progress and payments.</li>
        <li><strong>Cloudflare R2</strong> — stores the chapter audio and serves it through links that expire after a few minutes.</li>
        <li><strong>Razorpay</strong> — processes membership payments in India and is the merchant of record for each transaction.</li>
      </ul>
      <p>
        We may also disclose data where the law requires it, or to establish or defend a legal claim. If MG World is
        ever reorganised, account data may transfer to the successor entity under the same terms.
      </p>

      <h2>6. Cookies and local storage</h2>
      <p>
        Shruti does not set advertising or analytics cookies. We store a sign-in token in your browser’s local
        storage so you stay signed in, and small preferences such as your chosen playback speed. Clearing site data
        signs you out. Razorpay may set its own cookies during checkout, under its privacy policy.
      </p>

      <h2>7. How long we keep it</h2>
      <p>
        Account and listening data stay while your account is open. When you ask us to delete an account, we remove
        the personal data within 30 days, and backups roll over within 90 days. Payment records are kept for as long
        as Indian tax and accounting rules require. Anonymous, aggregated counts (for example, how many people
        finished a chapter) may be kept indefinitely.
      </p>

      <h2>8. Security</h2>
      <p>
        Traffic is encrypted with HTTPS. Passwords are hashed, sessions expire, and chapter audio is delivered
        through signed links that stop working after a few minutes. No system is perfect; if we ever suffer a breach
        that affects your data, we will tell you and the relevant authority as the law requires.
      </p>

      <h2>9. Your rights</h2>
      <p>You can ask us to:</p>
      <ul>
        <li>show you the personal data we hold about you, and give you a copy;</li>
        <li>correct anything that is wrong;</li>
        <li>delete your account and the data attached to it;</li>
        <li>withdraw consent where our processing relies on it;</li>
        <li>complain to a data protection authority.</li>
      </ul>
      <p>
        Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> from the address on your account. We answer
        within 30 days. We may need to confirm your identity before acting, and some records — such as a completed
        payment — must be kept even after an account closes.
      </p>

      <h2>10. Children</h2>
      <p>
        Shruti is a paid membership archive and is not directed at children under 18. If you are under 18, please
        use it only with a parent or guardian’s consent and their payment method.
      </p>

      <h2>11. Where your data is processed</h2>
      <p>
        Our providers operate data centres in several countries, including India, the European Union and the United
        States. Where data leaves India, we rely on the providers’ contractual safeguards for international
        transfers.
      </p>

      <h2>12. Changes to this policy</h2>
      <p>
        If we change how we handle personal data, we will update this page and its effective date, and — for
        anything significant — tell you by email before it takes effect.
      </p>
    </LegalPage>
  )
}

export function TermsPage() {
  return (
    <LegalPage
      title="Terms of Use"
      lede="These terms cover your use of Shruti, the listening archive published by MG World. They are written to be read: no clause hidden in capitals."
    >
      <h2>1. Agreement</h2>
      <p>
        By creating an account or listening to the archive you agree to these terms. If you do not agree, please do
        not use the service. MG World may update these terms; the effective date at the top of this page shows the
        current version.
      </p>

      <h2>2. Your account</h2>
      <p>
        You need an account to save works and listen beyond the free previews. Give accurate details, keep your
        password to yourself, and tell us promptly if you think someone else has access. You are responsible for
        activity under your account. One membership is for one listener; please do not share credentials.
      </p>

      <h2>3. Memberships and payments</h2>
      <ul>
        <li>
          <strong>Scholar</strong> is ₹199 for 30 days of access. <strong>Patron</strong> is ₹1,999 for 365 days,
          including the Masterclasses shelf.
        </li>
        <li>
          Memberships are prepaid for the stated period. We do not store your card and we do not charge you again
          automatically — you choose when to renew.
        </li>
        <li>
          Payments are processed by Razorpay. A membership starts once Razorpay confirms the payment, and the access
          tier shown on your Membership page is the authoritative record.
        </li>
        <li>
          If a payment fails, is charged twice, or you believe you were charged in error, write to us and we will
          put it right. Statutory consumer rights are not affected.
        </li>
        <li>Prices are in Indian rupees and include applicable taxes unless shown otherwise at checkout.</li>
      </ul>

      <h2>4. The archive and its licence</h2>
      <p>
        The works read aloud here are the writings and speeches of Dr B. R. Ambedkar, which are in the public
        domain. The recordings, translations, edits, cover artwork, site design and software are the property of MG
        World or its licensors.
      </p>
      <p>
        We grant you a personal, non-transferable licence to listen within the app for your own use. You may not
        download, re-upload, redistribute or publicly play the narration, or use the archive to train a machine
        learning model, without our written permission.
      </p>

      <h2>5. Acceptable use</h2>
      <p>
        Do not attempt to bypass access controls, scrape the catalogue, probe the API, interfere with other
        listeners, or use the service for anything unlawful. We may suspend an account that does, and we will always
        try to explain why.
      </p>

      <h2>6. Availability</h2>
      <p>
        We work to keep the archive online, but it depends on hosting, storage and payment providers, and may be
        unavailable during maintenance or outages. Features may change as the archive grows.
      </p>

      <h2>7. Ending access</h2>
      <p>
        You can stop using Shruti at any time and ask us to delete your account. We may end access if these terms
        are seriously breached or if we are required to by law. Where a membership is still running, we will explain
        what happens to the remaining period.
      </p>

      <h2>8. Liability</h2>
      <p>
        The archive is provided as it is. To the extent the law allows, MG World is not liable for indirect losses,
        lost profits or lost data arising from your use of the service, and our total liability is limited to the
        amount you paid us in the twelve months before the claim. Nothing here limits liability that cannot be
        limited by law.
      </p>

      <h2>9. Governing law</h2>
      <p>
        These terms are governed by the laws of India, and the courts of India have exclusive jurisdiction over any
        dispute. If a clause is found unenforceable, the rest of the terms continue to apply.
      </p>

      <h2>10. Contact</h2>
      <p>
        MG World · Shruti — <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. We read every message.
      </p>
    </LegalPage>
  )
}
