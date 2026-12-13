import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle } from 'lucide-react'
import { Logo } from './Logo'

type Props = { children: ReactNode }
type State = { failed: boolean }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Shruti could not render this page', error, info.componentStack)
  }

  render() {
    if (!this.state.failed) return this.props.children

    return (
      <div className="not-found error-page" role="alert">
        <Logo />
        <AlertTriangle size={30} strokeWidth={1.6} aria-hidden="true" />
        <h1>This page lost its place.</h1>
        <p>Something went wrong while rendering the archive. Your saved works are still intact.</p>
        <div className="not-found__actions">
          <button type="button" className="button button--primary" onClick={() => window.location.reload()}>
            Reload the page
          </button>
          <a className="button button--outline" href="/">
            Back to home
          </a>
        </div>
      </div>
    )
  }
}
