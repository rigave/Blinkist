# Shruti — frontend

The listener web app and staff console for Shruti, MG World's paid listening archive for history, speeches and teachings.

## Run locally

```bash
cd frontend
npm install
npm run dev
```

Production build:

```bash
npm run build
npm run preview
```

## What is built

- Responsive landing page with a split hero, live 15-second audio preview, archive shelf, quotation band, three membership plans and footer.
- Login screen at `/login` with Google / Apple placeholder buttons in prototype mode, plus email/password (and account creation) when the API is configured.
- Privacy Policy at `/privacy` and Terms of Use at `/terms`: standalone, responsive legal pages with the same MG World lockup, linked from the footer and the login screen.
- Brand assets live in `public/brand/` (website logo, app icons, 1200×630 social card); `index.html` points the favicon, Apple touch icon, manifest and Open Graph tags at them.
- Protected product area at `/app` with a fixed archive rail, search and account menu:
  - `/app` — For you dashboard
  - `/app/today` — Today's free listen with working 15-second preview
  - `/app/explore` — searchable, filterable catalogue
  - `/app/library` — real plan strip, saved shelf, listening progress and sync status
  - `/app/membership` — current access, plan cards, Razorpay checkout and payment history
  - `/app/settings` — subscription, profile updates, password change, listening, email, services and gifts tabs
  - `/app/books/:id` — work detail with chapter list, 15-second preview player, entitlement-aware chapter gating, save-for-later and resume progress
  - `/app/spaces`, `/app/highlights`, `/app/infographics`, `/app/masterclasses`, `/app/help` — consistent empty states for the remaining sidebar items
- Staff console at `/admin` (signed in; API mode additionally requires the `STAFF` role):
  - `/admin` — catalogue overview with counts, recent additions and a publishing checklist
  - `/admin/analytics` — live catalogue, audience, membership, listening and payment analytics
  - `/admin/books` — searchable table with status filters, edit and delete, including async error messages and retry
  - `/admin/books/new` — add a work with live cover preview, shelf, chapters, narration, audio attachment, access tier and draft/publish controls
  - `/admin/books/:id` — edit an existing work
  - `/admin/categories` — shelves with live counts and a catalogue reset
- The admin form writes through `src/context/LibraryContext.tsx`. In prototype mode it persists to `localStorage`, so a newly added book immediately appears in Explore, My library, For you and the landing shelf. Drafts stay in the staff console until they are published.
- With `VITE_API_URL` set, the same provider loads `/catalogue/books` (or `/admin/books` for staff) and sends create/update/delete through the API. Writes are optimistic, roll back on failure and surface the API's message in a retryable banner. The editor waits for the catalogue before mounting, so deep links never open an empty form.
- Saved works and listening positions sync to `/library` when signed in: saves send immediately, progress is throttled to one write every four seconds, and failures keep the local value with a retry banner in My library. Without an API they persist under `shruti.listening.v1`.
- Each work carries an ordered chapter list with title, length and a free-preview flag. The work page gates chapters by the signed-in listener's billing tier, not just by `Open` vs preview: `Open` works unlock every chapter, while `Scholar` / `Patron` works open after a matching Razorpay purchase.
- Membership reads `/billing/summary`, offers the two API plans and opens Razorpay Checkout through `src/lib/razorpay.ts`. The verified result refreshes the tier and payment history. With missing Razorpay keys the page explains the configuration gap instead of failing.
- The API client (`src/lib/api.ts`) adds a 60-second timeout (Render free instances sleep), maps network failures to readable messages, and raises `shruti:session-expired` on a `401`, which signs the listener out and returns them to `/login`.
- A top-level `ErrorBoundary` keeps a render crash inside the archive chrome instead of a blank page.
- Generated covers extend the original four bespoke covers. New works pick one of four typographic themes (`src/components/Cover.tsx`).
- Session lives in `localStorage` (`shruti.session`); with the API enabled it also stores a JWT (`shruti.token`) and restores it through `/auth/me`. Prototype mode keeps the one-field email sign-in and treats the visitor as staff so the console stays reviewable.
- Routing with `react-router-dom`; `src/App.tsx` holds the route map and `ProtectedRoute` guards `/app`.
- Plain CSS design system in `src/index.css` (marketing) and `src/app.css` (auth + product) using the supplied palette:
  - Banana Cream `#FFE74C`
  - Ghost White `#F7F5FB`
  - Graphite `#312F2F`
  - Soft Periwinkle `#957FEF`
  - Medium Slate Blue `#7161EF`
- React + TypeScript + Vite. No UI framework dependency; `lucide-react` is used for icons.
- Real catalogue data lives in `src/data/library.ts`, based on the four works already supplied in this workspace.
- Real narration excerpt: `public/audio/why-i-am-an-atheist-preview.mp3` (15-second preview in the hero).
- CSS-only cover art, so no book scans are required for the first build.

## Deployment

- Vercel project root: `frontend`
- Build command: `npm run build`
- Output directory: `dist`
- Add `VITE_API_URL` in Vercel once the Render API is live. Without it the app stays in prototype mode.

## Backend integration

The API lives in `../backend` (Express + Prisma + PostgreSQL + Razorpay). Copy `.env.example` to `.env.local` and set `VITE_API_URL=http://localhost:4000`, then run `npm run dev` alongside the API. Shared shapes live in `src/lib/api.ts`.

Implemented against the API: email/password auth and registration, session restore, password changes, staff role gating, catalogue reads and CRUD, analytics, saved works and progress sync, Razorpay checkout with signature verification, and per-chapter audio upload to Cloudflare R2 with gated signed playback.

Still pending:

- Bucket credentials: uploads answer `503` until `R2_*` is set on the API, and works without narration still stream the bundled 15-second sample
- A production Razorpay account and webhook registration
- Deploying the API to Render and the frontend to Vercel

See `../backend/README.md` for migrations, seeding, payment flow and deployment.
