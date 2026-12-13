import bcrypt from 'bcryptjs'
import { Router } from 'express'
import { prisma } from '../db.js'
import { asyncHandler, HttpError, parseBody } from '../http.js'
import { authLimiter } from '../middleware/rate-limit.js'
import { loginSchema, registerSchema, updateNameSchema, changePasswordSchema } from '../schemas.js'
import { serializeUser } from '../serializers.js'
import { requireAuth, signToken } from '../middleware/auth.js'

export const authRoutes = Router()

function nameFromEmail(email: string) {
  const local = email.split('@')[0] ?? ''
  const cleaned = local.replace(/[._-]+/g, ' ').trim()
  if (!cleaned) return 'Listener'
  return cleaned.replace(/\b\w/g, (letter) => letter.toUpperCase())
}

authRoutes.post(
  '/register',
  authLimiter,
  asyncHandler(async (req, res) => {
    const body = parseBody(registerSchema, req.body)
    const email = body.email.toLowerCase()

    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing) {
      throw new HttpError(409, 'An account already uses that email. Sign in instead.')
    }

    const passwordHash = await bcrypt.hash(body.password, 12)
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        name: body.name?.trim() || nameFromEmail(email),
      },
    })

    res.status(201).json({ token: signToken(user.id), user: serializeUser(user) })
  }),
)

authRoutes.post(
  '/login',
  authLimiter,
  asyncHandler(async (req, res) => {
    const body = parseBody(loginSchema, req.body)
    const email = body.email.toLowerCase()

    const user = await prisma.user.findUnique({ where: { email } })
    const valid = user ? await bcrypt.compare(body.password, user.passwordHash) : false
    if (!user || !valid) {
      throw new HttpError(401, 'That email and password do not match.')
    }

    res.json({ token: signToken(user.id), user: serializeUser(user) })
  }),
)

authRoutes.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({ user: serializeUser(req.user!) })
  }),
)

authRoutes.patch(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const body = parseBody(updateNameSchema, req.body)
    const user = await prisma.user.update({
      where: { id: req.user!.id },
      data: { name: body.name },
    })
    res.json({ user: serializeUser(user) })
  }),
)

authRoutes.patch(
  '/password',
  requireAuth,
  authLimiter,
  asyncHandler(async (req, res) => {
    const body = parseBody(changePasswordSchema, req.body)
    const user = await prisma.user.findUnique({ where: { id: req.user!.id } })
    if (!user || !(await bcrypt.compare(body.currentPassword, user.passwordHash))) {
      throw new HttpError(400, 'Your current password does not match.')
    }
    if (body.currentPassword === body.newPassword) {
      throw new HttpError(400, 'Choose a password you have not used here before.')
    }

    const passwordHash = await bcrypt.hash(body.newPassword, 12)
    await prisma.user.update({ where: { id: user.id }, data: { passwordHash } })
    res.status(204).end()
  }),
)
