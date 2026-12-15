# Shruti API

Express + Prisma backend for the Shruti listening archive. It matches the frontend types in `../frontend/src/data/library.ts`, so the catalogue response can replace the local seed list without changes.

## Stack

- Node 20+ / TypeScript
- Express 4
- Prisma 6 on PostgreSQL (Neon in production)
- JWT auth with bcrypt password hashes
- Zod request validation
- Razorpay orders, signature verification and webhooks
- Helmet, CORS and per-route rate limiting

## Local setup

1. Create a PostgreSQL database. For Neon:

   ```bash
   # Copy the pooled connection string from the Neon dashboard
   ```

2. Copy the environment file and fill it in:

   ```bash
   cp .env.example .env
   ```

   | Variable | Purpose |
   | --- | --- |
   | `DATABASE_URL` | PostgreSQL connection string (`?sslmode=require` for Neon) |
   | `JWT_SECRET` | Long random string; at least 16 characters |
   | `PORT` | API port, default `4000` |
   | `CLIENT_ORIGIN` | Allowed web origin(s), comma-separated; trailing slashes are ignored |
   | `SEED_STAFF_EMAIL` | Staff login created by the seed |
   | `SEED_STAFF_PASSWORD` | Password for that staff login |
   | `RAZORPAY_KEY_ID` | Razorpay key id; checkout stays disabled without it |
   | `RAZORPAY_KEY_SECRET` | Razorpay key secret used to sign orders |
   | `RAZORPAY_WEBHOOK_SECRET` | Secret configured on the Razorpay webhook |

   Billing endpoints answer `503` with a clear message when the Razorpay keys are missing, so the rest of the API stays usable without them.

3. Install, migrate and seed:

   ```bash
   npm install
   npx prisma migrate dev --name init
   npm run db:seed
   ```

4. Run the API:

   ```bash
   npm run dev
   ```

   Health check: `GET http://localhost:4000/health`.

The seed creates four published works and a `STAFF` account using `SEED_STAFF_EMAIL` / `SEED_STAFF_PASSWORD`. It never prints the password.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | `tsx watch` on `src/index.ts` |
| `npm run build` | TypeScript build to `dist/` |
| `npm start` | Run the built server |
| `npm run typecheck` | Types only |
| `npm test` | Unit tests for catalogue mapping and seeding |
| `npm run prisma:migrate` | Create/apply a dev migration |
| `npm run prisma:deploy` | Apply migrations in production |
| `npm run db:seed` | Seed catalogue and staff account |

## Routes

Public:

| Method | Path | Returns |
| --- | --- | --- |
| `GET` | `/health` | Service status |
| `GET` | `/catalogue/books` | Published works with chapters; optional `?category=` |
| `GET` | `/catalogue/books/:id` | One published work |
| `GET` | `/catalogue/books/:bookId/chapters/:chapterId/audio` | Signed audio URL for a free preview or an open-shelf chapter |
| `POST` | `/auth/register` | `{ email, password, name? }` → `{ token, user }` |
| `POST` | `/auth/login` | `{ email, password }` → `{ token, user }` |
| `POST` | `/billing/webhook` | Razorpay webhook; requires `X-Razorpay-Signature` |

Signed in (`Authorization: Bearer <token>`):

| Method | Path | Returns |
| --- | --- | --- |
| `GET` | `/auth/me` | Current user |
| `PATCH` | `/auth/me` | Update `name` |
| `PATCH` | `/auth/password` | `{ currentPassword, newPassword }` → `204` |
| `GET` | `/library` | Saved ids and progress map |
| `PUT` | `/library/saved/:bookId` | Save a published work |
| `DELETE` | `/library/saved/:bookId` | Remove a saved work |
| `PUT` | `/library/progress/:bookId` | `{ chapterId, positionSec }` |
| `DELETE` | `/library/progress/:bookId` | Clear progress |
| `GET` | `/library/books/:bookId/chapters/:chapterId/audio` | Signed audio URL when the listener's tier covers the chapter |
| `GET` | `/billing/summary` | Plan, expiry, payment history, configured flag |
| `POST` | `/billing/orders` | `{ plan: "scholar_monthly" \| "patron_yearly" }` → Razorpay order |
| `POST` | `/billing/verify` | `{ orderId, paymentId, signature }` → refreshed summary |

Staff only (`role = STAFF`):

| Method | Path | Returns |
| --- | --- | --- |
| `GET` | `/admin/books` | All works, drafts included |
| `POST` | `/admin/books` | Create from the editor payload |
| `PUT` | `/admin/books/:id` | Replace fields and chapter list |
| `DELETE` | `/admin/books/:id` | Delete a work and its saves/progress |
| `POST` | `/admin/catalogue/reset` | Restore the four seed works |
| `GET` | `/admin/analytics` | Catalogue, audience, billing and listening aggregates |
| `GET` | `/admin/uploads/status` | `{ configured, maxBytes }` for the R2 bucket |
| `POST` | `/admin/uploads/audio` | `{ fileName, contentType, size, bookId? }` → presigned PUT URL and key |
| `DELETE` | `/admin/uploads/audio?key=` | Remove a stored chapter file |

Book payloads use the same shape as the editor: `title`, `author`, `category`, `status` (`Published` / `Draft`), `access` (`Open` / `Scholar` / `Patron`), `coverTheme`, `variant`, `chapterList[]` with `title`, `durationSec`, `isPreview`, and optional `audioKey`. The work id is a slug derived from the title; chapters are renumbered from the array order and keyed as `<bookId>-chapter-<n>`, so editing a work keeps its progress rows intact.

## Access model

- `Book.access` is the tier needed for the full work: `OPEN`, `SCHOLAR`, `PATRON`.
- `Chapter.isPreview` marks chapters free to every listener.
- `Entitlement` stores granted tiers per user (`SCHOLAR` / `PATRON`), with an optional expiry.
- `Subscription` mirrors Razorpay records: plan, status, provider ids and current period end.

## Chapter audio (Cloudflare R2)

Narration never passes through the API. The flow is:

1. The editor asks `POST /admin/uploads/audio` for a ticket. The API validates the mime type and size, then signs a 15-minute `PUT` for a server-generated key such as `books/annihilation-of-caste/lx2f9q-4c1a7b32.mp3`.
2. The browser uploads the file straight to R2 (XMLHttpRequest, so progress can be shown). `express.json`'s 1 MB limit and the instance's memory are untouched.
3. Saving the work stores only `audioKey` on the `Chapter` row.
4. Playback calls the catalogue route (previews and open works) or the library route (members). Both check `canPlayChapter()` — staff, previews and open works pass; everything else needs an entitlement ranked at least as high as `Book.access` — then redirect the browser to a 5-minute signed `GET` URL.
5. Replacing or removing audio deletes the previous object, so the bucket does not accumulate orphans.

Environment: `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, optional `AUDIO_URL_TTL_SECONDS` (default 300) and `AUDIO_MAX_UPLOAD_MB` (default 200). Leave them blank and the API still boots; uploads and playback answer `503` until a bucket is connected.

The bucket needs a CORS rule or the browser upload fails at the preflight:

```json
[
  {
    "AllowedOrigins": ["https://blinkist-psi.vercel.app", "http://localhost:5173"],
    "AllowedMethods": ["PUT", "GET", "HEAD"],
    "AllowedHeaders": ["content-type"],
    "MaxAgeSeconds": 3600
  }
]
```

## Payments

1. `POST /billing/orders` creates a Razorpay order for a known plan and stores the `PENDING` subscription with `providerOrderId`.
2. The browser opens Razorpay Checkout and posts the signed result to `/billing/verify`.
3. The API recomputes the HMAC with `RAZORPAY_KEY_SECRET`; on success it marks the subscription `ACTIVE`, sets `currentPeriodEnd` from the plan period, upserts the `Entitlement`, and returns the refreshed summary.
4. `POST /billing/webhook` accepts `payment.captured` and `payment.refunded` events signed with `RAZORPAY_WEBHOOK_SECRET`. Captures activate the same subscription; refunds mark it `REFUNDED` and clear the entitlement. Repeat captures and verifications are idempotent.

Signed audio URLs are handled by `/catalogue/books/:bookId/chapters/:chapterId/audio` and `/library/books/:bookId/chapters/:chapterId/audio`; see **Chapter audio** above.

## Deploying to Render

- Root directory: `backend`
- Build command: `npm ci --include=dev && npm run prisma:generate && npm run prisma:deploy && npm run build`
- Start command: `npm start`
- Set the same environment variables as `.env.example`; add the Vercel domain to `CLIENT_ORIGIN`.
- Register `https://<api-host>/billing/webhook` in Razorpay with the same `RAZORPAY_WEBHOOK_SECRET`.
- Run `npm run db:seed` once from a shell after the first deploy, or create the staff account another way.

## Known follow-ups

- Add email verification and password reset. Login, register and password changes are rate limited.
- Move the token from `localStorage` to an httpOnly cookie once the app and API share a site.
- Seed works still point at the bundled 15-second sample until narration is uploaded for them.
- `npm audit` reports an advisory in Prisma's config tooling (`effect`); it is not reachable from API requests. Track the upstream Prisma release.
