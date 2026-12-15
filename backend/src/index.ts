import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { env } from './env.js'
import { errorHandler, notFound } from './http.js'
import { adminRoutes } from './routes/admin.js'
import { authRoutes } from './routes/auth.js'
import { catalogueAudioRoutes, libraryAudioRoutes } from './routes/audio.js'
import { billingRoutes } from './routes/billing.js'
import { catalogueRoutes } from './routes/catalogue.js'
import { libraryRoutes } from './routes/library.js'
import { uploadRoutes } from './routes/uploads.js'

const app = express()

app.disable('x-powered-by')
app.set('trust proxy', 1)

// Browsers send origins without a trailing slash; normalize configured values
// so `https://app.vercel.app/` and `https://app.vercel.app` both work.
const allowedOrigins = env.CLIENT_ORIGIN.split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean)

app.use(
  helmet({
    // The API only serves JSON; the web app is hosted separately on Vercel.
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  }),
)
app.use(
  cors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Authorization', 'Content-Type', 'Accept', 'X-Razorpay-Signature'],
    maxAge: 86400,
  }),
)
app.use(
  express.json({
    limit: '1mb',
    verify: (req, _res, buffer) => {
      // Razorpay signs the exact bytes, so keep them before parsing.
      ;(req as unknown as { rawBody?: Buffer }).rawBody = Buffer.from(buffer)
    },
  }),
)

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'shruti-api' })
})

app.use('/auth', authRoutes)
app.use('/billing', billingRoutes)
app.use('/catalogue', catalogueAudioRoutes)
app.use('/catalogue', catalogueRoutes)
app.use('/library', libraryAudioRoutes)
app.use('/library', libraryRoutes)
app.use('/admin/uploads', uploadRoutes)
app.use('/admin', adminRoutes)

app.use(notFound)
app.use(errorHandler)

const server = app.listen(env.PORT, () => {
  console.log(`Shruti API listening on http://localhost:${env.PORT}`)
})

function shutdown(signal: string) {
  console.log(`${signal} received, closing the Shruti API.`)
  server.close(() => process.exit(0))
}

process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT', () => shutdown('SIGINT'))
