import { z } from 'zod'

export const registerSchema = z.object({
  name: z.string().trim().min(1, 'Tell us what to call you.').max(80).optional(),
  email: z.string().trim().email('Use a valid email address.').max(200),
  password: z.string().min(8, 'Use at least 8 characters.').max(128),
})

export const loginSchema = z.object({
  email: z.string().trim().email('Use a valid email address.').max(200),
  password: z.string().min(1, 'Enter your password.').max(128),
})

export const updateNameSchema = z.object({
  name: z.string().trim().min(1, 'Tell us what to call you.').max(80),
})

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password.').max(128),
  newPassword: z.string().min(8, 'Use at least 8 characters for the new password.').max(128),
})

export const billingPlanSchema = z.object({
  plan: z.enum(['scholar_monthly', 'patron_yearly']),
})

export const billingVerifySchema = z.object({
  orderId: z.string().trim().min(1).max(120),
  paymentId: z.string().trim().min(1).max(120),
  signature: z.string().trim().min(1).max(300),
})

const chapterInputSchema = z.object({
  id: z.string().trim().min(1).max(160).optional(),
  title: z.string().trim().min(1, 'Give every chapter a title.').max(200),
  durationSec: z.number().int().min(0).max(24 * 60 * 60).default(0),
  isPreview: z.boolean().default(false),
  audioKey: z.string().trim().max(500).optional(),
})

export const bookInputSchema = z.object({
  title: z.string().trim().min(1, 'Give the work a title.').max(200),
  shortTitle: z.string().trim().max(200).optional(),
  author: z.string().trim().min(1, 'Credit an author or speaker.').max(200),
  year: z.string().trim().max(40).default(''),
  category: z.string().trim().min(1, 'Choose a shelf.').max(80),
  blurb: z.string().trim().max(1000).default(''),
  narrator: z.string().trim().max(120).optional(),
  duration: z.string().trim().max(40).optional(),
  access: z.enum(['Open', 'Scholar', 'Patron']).default('Open'),
  status: z.enum(['Published', 'Draft']).default('Draft'),
  coverTheme: z.enum(['violet', 'cream', 'ink', 'periwinkle']).optional(),
  variant: z.enum(['caste', 'speeches', 'visa', 'atheist', 'custom']).optional(),
  hasAudio: z.boolean().default(false),
  addedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD for the added date.')
    .optional(),
  chapterList: z.array(chapterInputSchema).min(1, 'Add at least one chapter.'),
})

export const audioUploadSchema = z.object({
  fileName: z.string().trim().min(1, 'Choose an audio file.').max(200),
  contentType: z.string().trim().min(1).max(120),
  size: z.number().int().positive('The file looks empty.'),
  bookId: z.string().trim().max(120).optional(),
})

export const progressSchema = z.object({
  chapterId: z.string().min(1),
  positionSec: z.number().finite().min(0),
})
