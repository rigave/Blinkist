import { Link, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { BillingProvider } from './context/BillingContext'
import { LibraryProvider } from './context/LibraryContext'
import { ListeningProvider } from './context/ListeningContext'
import { ProtectedRoute } from './components/ProtectedRoute'
import { AppShell } from './components/AppShell'
import { AdminShell } from './pages/admin/AdminShell'
import { AdminOverviewPage } from './pages/admin/AdminOverviewPage'
import { AdminAnalyticsPage } from './pages/admin/AdminAnalyticsPage'
import { AdminBooksPage } from './pages/admin/AdminBooksPage'
import { AdminCategoriesPage } from './pages/admin/AdminCategoriesPage'
import { BookEditorPage } from './pages/admin/BookEditorPage'
import { LandingPage } from './pages/LandingPage'
import { LoginPage } from './pages/LoginPage'
import { ForYouPage } from './pages/ForYouPage'
import { TodayPage } from './pages/TodayPage'
import { ExplorePage } from './pages/ExplorePage'
import { BookDetailPage } from './pages/BookDetailPage'
import { LibraryPage } from './pages/LibraryPage'
import { MembershipPage } from './pages/MembershipPage'
import { SettingsPage } from './pages/SettingsPage'
import { PrivacyPage, TermsPage } from './pages/LegalPages'
import {
  HelpPage,
  HighlightsPage,
  InfographicsPage,
  MasterclassesPage,
  SpacesPage,
} from './pages/FeaturePages'
import { Logo } from './components/Logo'

function NotFoundPage() {
  return (
    <div className="not-found">
      <Logo />
      <h1>This shelf is empty.</h1>
      <p>The page you were looking for is not in the archive.</p>
      <Link className="button button--primary" to="/">
        Back to home
      </Link>
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BillingProvider>
        <LibraryProvider>
          <ListeningProvider>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/terms" element={<TermsPage />} />

              <Route element={<ProtectedRoute />}>
                <Route path="/app" element={<AppShell />}>
                  <Route index element={<ForYouPage />} />
                  <Route path="today" element={<TodayPage />} />
                  <Route path="explore" element={<ExplorePage />} />
                  <Route path="books/:id" element={<BookDetailPage />} />
                  <Route path="library" element={<LibraryPage />} />
                  <Route path="membership" element={<MembershipPage />} />
                  <Route path="settings" element={<SettingsPage />} />
                  <Route path="spaces" element={<SpacesPage />} />
                  <Route path="highlights" element={<HighlightsPage />} />
                  <Route path="infographics" element={<InfographicsPage />} />
                  <Route path="masterclasses" element={<MasterclassesPage />} />
                  <Route path="help" element={<HelpPage />} />
                </Route>

                <Route path="/admin" element={<AdminShell />}>
                  <Route index element={<AdminOverviewPage />} />
                  <Route path="analytics" element={<AdminAnalyticsPage />} />
                  <Route path="books" element={<AdminBooksPage />} />
                  <Route path="books/new" element={<BookEditorPage />} />
                  <Route path="books/:id" element={<BookEditorPage />} />
                  <Route path="categories" element={<AdminCategoriesPage />} />
                </Route>
              </Route>

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </ListeningProvider>
        </LibraryProvider>
      </BillingProvider>
    </AuthProvider>
  )
}
