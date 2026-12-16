# Shruti — The listening archive

History, worth hearing. MG World's full-stack listening archive of the speeches, memoirs and writings of Dr. B. R. Ambedkar.

## Brand

Shruti is the product; **MG World** is the house mark. The lockup keeps both together — the MG World logo with a small tracked `SHRUTI` label — in the site header, app rail, login screen and footer.

- Logo and app icons: `frontend/public/brand/` (`mg-world.svg`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, `og-cover.png`)
- Favicon: `frontend/public/favicon.svg`; web manifest at `frontend/public/site.webmanifest`
- Legal pages: `/privacy` and `/terms`, linked from the footer and the login screen


## Projects

| Folder | What it is |
| --- | --- |
| [`frontend/`](frontend/) | React 19 + TypeScript + Vite listener app and staff console |
| [`backend/`](backend/) | Express + Prisma + PostgreSQL API with email/password auth, Razorpay billing and Cloudflare R2 chapter audio |

## Run both

```bash
# Terminal 1 — API
cd backend
cp .env.example .env      # add DATABASE_URL and JWT_SECRET
npm install
npx prisma migrate dev --name init
npm run db:seed
npm run dev               # http://localhost:4000

# Terminal 2 — web app
cd frontend
cp .env.example .env      # VITE_API_URL=http://localhost:4000
npm install
npm run dev               # http://localhost:5173
```

Without `VITE_API_URL`, the frontend runs in prototype mode: catalogue, session, saves and progress stay in `localStorage`, and any email signs in. With it, auth, the catalogue, saved works and listening progress are API-backed, and membership checkout uses Razorpay (add the Razorpay keys on the API to enable it).

Staff console: `/admin` — sign in with the seeded `SEED_STAFF_EMAIL` / `SEED_STAFF_PASSWORD` account when the API is enabled. In prototype mode any signed-in visitor can use it. The console includes catalogue CRUD, a reset, and live analytics at `/admin/analytics`.

## Screens

Screenshots live at the repository root: landing (`preview-desktop.png`, `preview-mobile.png`), dashboard (`preview-dashboard.png`), library (`preview-library.png`), work detail and player (`book-detail.png`, `book-player.png`, `book-detail-mobile.png`), and the staff console (`admin-*.png`).

## Palette

Banana Cream `#FFE74C`, Ghost White `#F7F5FB`, Graphite `#312F2F`, Soft Periwinkle `#957FEF`, Medium Slate Blue `#7161EF`.

See each project's README for routes, data shape and deployment notes.
