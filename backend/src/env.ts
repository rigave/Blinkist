import 'dotenv/config'
import { z } from 'zod'

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
  RAZORPAY_KEY_ID: z.string().default(''),
  RAZORPAY_KEY_SECRET: z.string().default(''),
  RAZORPAY_WEBHOOK_SECRET: z.string().default(''),
  // Cloudflare R2 audio storage. Optional: the API boots without it and the
  // chapter audio routes answer 503 until the bucket is connected.
  R2_ACCOUNT_ID: z.string().trim().default(''),
  R2_ACCESS_KEY_ID: z.string().trim().default(''),
  R2_SECRET_ACCESS_KEY: z.string().trim().default(''),
  R2_BUCKET: z.string().trim().default(''),
  AUDIO_URL_TTL_SECONDS: z.coerce.number().int().min(60).max(24 * 60 * 60).default(300),
  AUDIO_MAX_UPLOAD_MB: z.coerce.number().int().min(1).max(2048).default(200),
  SEED_STAFF_EMAIL: z.string().email().default('admin@shruti.app'),
  SEED_STAFF_PASSWORD: z.string().min(8).default('change-me-now'),
})

const parsed = schema.safeParse(process.env)

if (!parsed.success) {
  const details = parsed.error.issues.map((issue) => `  ${issue.path.join('.')}: ${issue.message}`).join('\n')
  console.error(`Invalid environment:\n${details}\n\nCopy .env.example to .env and fill it in.`)
  process.exit(1)
}

export const env = parsed.data
