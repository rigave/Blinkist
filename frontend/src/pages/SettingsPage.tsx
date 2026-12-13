import { type FormEvent, useState } from 'react'
import {
  Check,
  Gift,
  Headphones,
  Info,
  KeyRound,
  LockKeyhole,
  Settings as SettingsIcon,
  Sparkles,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useBilling } from '../context/BillingContext'
import { apiEnabled, ApiError } from '../lib/api'

const tabs = ['Account', 'Content', 'Email preferences', 'Connected services', 'Gifts'] as const
type Tab = (typeof tabs)[number]

export function SettingsPage() {
  const { user, updateName, changePassword } = useAuth()
  const { summary } = useBilling()
  const [activeTab, setActiveTab] = useState<Tab>('Account')
  const [name, setName] = useState(user?.name ?? '')
  const [saved, setSaved] = useState(false)
  const [profileError, setProfileError] = useState('')
  const [profilePending, setProfilePending] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [passwordState, setPasswordState] = useState<'idle' | 'saving' | 'saved'>('idle')
  const [passwordError, setPasswordError] = useState('')
  const [speed, setSpeed] = useState('1.0')
  const [autoplay, setAutoplay] = useState(true)
  const [downloads, setDownloads] = useState('standard')
  const [emails, setEmails] = useState({
    releases: true,
    notes: true,
    reminders: false,
  })

  const saveProfile = async (event: FormEvent) => {
    event.preventDefault()
    setProfileError('')
    setProfilePending(true)
    try {
      await updateName(name.trim() || 'Listener')
      setSaved(true)
    } catch (caught) {
      setSaved(false)
      setProfileError(caught instanceof ApiError ? caught.message : 'Could not save your name.')
    } finally {
      setProfilePending(false)
    }
  }

  const savePassword = async (event: FormEvent) => {
    event.preventDefault()
    setPasswordError('')

    if (newPassword.length < 8) {
      setPasswordError('Use at least 8 characters for the new password.')
      return
    }
    if (currentPassword === newPassword) {
      setPasswordError('Choose a password you have not used here before.')
      return
    }

    setPasswordState('saving')
    try {
      await changePassword(currentPassword, newPassword)
      setCurrentPassword('')
      setNewPassword('')
      setPasswordState('saved')
    } catch (caught) {
      setPasswordState('idle')
      setPasswordError(caught instanceof ApiError ? caught.message : 'Could not change your password.')
    }
  }

  return (
    <div className="app-page">
      <header className="app-page__head app-page__head--settings">
        <span className="settings-mark" aria-hidden="true">
          <SettingsIcon size={22} strokeWidth={1.8} />
        </span>
        <div>
          <h1>Settings</h1>
          <p>Your account, your pace, your archive.</p>
        </div>
      </header>

      <div className="settings-tabs" role="tablist" aria-label="Settings sections">
        {tabs.map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            id={`tab-${tab.replaceAll(' ', '-').toLowerCase()}`}
            aria-selected={activeTab === tab}
            aria-controls="settings-panel"
            className={`settings-tab ${activeTab === tab ? 'settings-tab--active' : ''}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      <div id="settings-panel" role="tabpanel" aria-labelledby={`tab-${activeTab.replaceAll(' ', '-').toLowerCase()}`}>
        {activeTab === 'Account' && (
          <div className="settings-stack">
            <section className="settings-card" aria-labelledby="subscription-title">
              <div className="settings-card__head">
                <div>
                  <h2 id="subscription-title">Your subscription</h2>
                  <p>One plan for the whole archive.</p>
                </div>
                <span className={`app-pill ${summary.tier !== 'OPEN' ? 'app-pill--accent' : ''}`}>
                  {summary.plan}
                </span>
              </div>

              <div className="plan-panel">
                <div>
                  <h3>{summary.plan}</h3>
                  <p>
                    {summary.tier === 'OPEN'
                      ? 'You’re on the free plan, with access to three preview chapters and the full archive index.'
                      : summary.expiresAt
                        ? `Every chapter is open until ${new Date(summary.expiresAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}.`
                        : 'Every chapter in the archive is open to you.'}
                  </p>
                </div>
                <Link className="button button--primary" to="/app/membership">
                  {summary.tier === 'OPEN' ? 'Compare plans' : 'Manage plan'}
                </Link>
              </div>
            </section>

            <section className="settings-card" aria-labelledby="profile-title">
              <div className="settings-card__head">
                <div>
                  <h2 id="profile-title">Profile</h2>
                  <p>How you appear in your own listening room.</p>
                </div>
              </div>

              <form className="settings-form" onSubmit={saveProfile}>
                <label htmlFor="profile-name">Name</label>
                <input
                  id="profile-name"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value)
                    setSaved(false)
                  }}
                />

                <label htmlFor="profile-email">Email</label>
                <input id="profile-email" value={user?.email ?? ''} readOnly />

                <div className="settings-form__actions">
                  <button className="button button--primary" type="submit" disabled={profilePending}>
                    {profilePending ? 'Saving…' : 'Save changes'}
                  </button>
                  {saved && (
                    <span className="settings-saved">
                      <Check size={15} strokeWidth={2.2} aria-hidden="true" />
                      Saved
                    </span>
                  )}
                  {profileError && (
                    <span className="settings-saved settings-saved--error" role="alert">
                      <Info size={15} strokeWidth={2} aria-hidden="true" />
                      {profileError}
                    </span>
                  )}
                </div>
              </form>
            </section>

            <section className="settings-card" aria-labelledby="security-title">
              <div className="settings-card__head">
                <div>
                  <h2 id="security-title">Access</h2>
                  <p>Your email and password protect this account.</p>
                </div>
              </div>
              <div className="settings-line">
                <span className="settings-line__icon">
                  <LockKeyhole size={18} strokeWidth={1.8} aria-hidden="true" />
                </span>
                <div>
                  <strong>Email &amp; password</strong>
                  <p>{user?.email}</p>
                </div>
                <span className="settings-line__meta">Active</span>
              </div>

              {apiEnabled ? (
                <form className="settings-form settings-password" onSubmit={savePassword}>
                  <h3>
                    <KeyRound size={16} strokeWidth={1.9} aria-hidden="true" />
                    Change password
                  </h3>
                  <label htmlFor="current-password">Current password</label>
                  <input
                    id="current-password"
                    type="password"
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(event) => {
                      setCurrentPassword(event.target.value)
                      setPasswordState('idle')
                      setPasswordError('')
                    }}
                  />
                  <label htmlFor="new-password">New password</label>
                  <input
                    id="new-password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    value={newPassword}
                    onChange={(event) => {
                      setNewPassword(event.target.value)
                      setPasswordState('idle')
                      setPasswordError('')
                    }}
                  />
                  <div className="settings-form__actions">
                    <button className="button button--outline" type="submit" disabled={passwordState === 'saving'}>
                      {passwordState === 'saving' ? 'Updating…' : 'Update password'}
                    </button>
                    {passwordState === 'saved' && (
                      <span className="settings-saved">
                        <Check size={15} strokeWidth={2.2} aria-hidden="true" />
                        Password updated
                      </span>
                    )}
                    {passwordError && (
                      <span className="settings-saved settings-saved--error" role="alert">
                        <Info size={15} strokeWidth={2} aria-hidden="true" />
                        {passwordError}
                      </span>
                    )}
                  </div>
                </form>
              ) : (
                <p className="settings-inline-note">
                  <Info size={15} strokeWidth={2} aria-hidden="true" />
                  Password changes are available when the Shruti API is connected.
                </p>
              )}
            </section>
          </div>
        )}

        {activeTab === 'Content' && (
          <div className="settings-stack">
            <section className="settings-card" aria-labelledby="playback-title">
              <div className="settings-card__head">
                <div>
                  <h2 id="playback-title">Listening</h2>
                  <p>Set the pace before you press play.</p>
                </div>
              </div>

              <div className="settings-form">
                <label htmlFor="playback-speed">Default playback speed</label>
                <select id="playback-speed" value={speed} onChange={(event) => setSpeed(event.target.value)}>
                  <option value="0.8">0.8×</option>
                  <option value="1.0">1.0×</option>
                  <option value="1.25">1.25×</option>
                  <option value="1.5">1.5×</option>
                </select>

                <label className="settings-toggle">
                  <span>
                    <strong>Autoplay next chapter</strong>
                    <small>Continue automatically when a chapter ends.</small>
                  </span>
                  <input
                    type="checkbox"
                    checked={autoplay}
                    onChange={(event) => setAutoplay(event.target.checked)}
                  />
                </label>

                <label htmlFor="download-quality">Download quality</label>
                <select
                  id="download-quality"
                  value={downloads}
                  onChange={(event) => setDownloads(event.target.value)}
                >
                  <option value="standard">Standard</option>
                  <option value="high">High</option>
                </select>
              </div>
            </section>
          </div>
        )}

        {activeTab === 'Email preferences' && (
          <div className="settings-stack">
            <section className="settings-card" aria-labelledby="email-title">
              <div className="settings-card__head">
                <div>
                  <h2 id="email-title">Email preferences</h2>
                  <p>Only the notes you want to receive.</p>
                </div>
              </div>

              <div className="settings-form">
                {[
                  ['releases', 'New works', 'Hear when a new work enters the archive.'],
                  ['notes', "The editor's note", 'One considered email each week.'],
                  ['reminders', 'Listening reminders', 'A gentle nudge to return to your shelf.'],
                ].map(([key, title, copy]) => (
                  <label className="settings-toggle" key={key}>
                    <span>
                      <strong>{title}</strong>
                      <small>{copy}</small>
                    </span>
                    <input
                      type="checkbox"
                      checked={emails[key as keyof typeof emails]}
                      onChange={(event) =>
                        setEmails((current) => ({ ...current, [key]: event.target.checked }))
                      }
                    />
                  </label>
                ))}
              </div>
            </section>
          </div>
        )}

        {activeTab === 'Connected services' && (
          <div className="settings-stack">
            <section className="settings-card" aria-labelledby="services-title">
              <div className="settings-card__head">
                <div>
                  <h2 id="services-title">Connected services</h2>
                  <p>Keep one account across your listening.</p>
                </div>
              </div>

              {['Google', 'Apple'].map((service) => (
                <div className="settings-line" key={service}>
                  <span className="settings-line__icon settings-line__icon--letter">
                    {service === 'Google' ? 'G' : 'A'}
                  </span>
                  <div>
                    <strong>{service}</strong>
                    <p>Social sign-in is not enabled yet.</p>
                  </div>
                  <button type="button" className="button button--outline button--small" disabled>
                    Coming soon
                  </button>
                </div>
              ))}
            </section>
          </div>
        )}

        {activeTab === 'Gifts' && (
          <div className="settings-stack">
            <section className="gift-card" aria-labelledby="gift-title">
              <span className="gift-card__icon">
                <Gift size={24} strokeWidth={1.8} aria-hidden="true" />
              </span>
              <div>
                <h2 id="gift-title">Give fifteen minutes.</h2>
                <p>Share a year of the archive with someone who keeps asking better questions.</p>
                <Link className="button button--cream" to="/#pricing">
                  <Sparkles size={16} strokeWidth={2} aria-hidden="true" />
                  Gift a membership
                </Link>
              </div>
            </section>

            <div className="settings-note">
              <Headphones size={18} strokeWidth={1.8} aria-hidden="true" />
              Gift memberships are delivered by email and can be redeemed after creating an account.
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
