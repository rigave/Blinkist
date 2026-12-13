import type { Role } from '@prisma/client'
import type { RequestHandler } from 'express'
import jwt from 'jsonwebtoken'
import { prisma } from '../db.js'
import { env } from '../env.js'
import { asyncHandler, HttpError } from '../http.js'

export type AuthedUser = {
  id: string
  email: string
  name: string
  role: Role
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthedUser
    }
  }
}

export function signToken(userId: string) {
  return jwt.sign({}, env.JWT_SECRET, { subject: userId, expiresIn: '7d' })
}

export const requireAuth: RequestHandler = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) {
    throw new HttpError(401, 'Sign in to continue.')
  }

  const token = header.slice('Bearer '.length).trim()
  let subject: string
  try {
    const payload = jwt.verify(token, env.JWT_SECRET)
    if (typeof payload === 'string' || !payload.sub) throw new Error('missing subject')
    subject = payload.sub
  } catch {
    throw new HttpError(401, 'That session has expired. Sign in again.')
  }

  const user = await prisma.user.findUnique({
    where: { id: subject },
    select: { id: true, email: true, name: true, role: true },
  })
  if (!user) throw new HttpError(401, 'That account no longer exists.')

  req.user = user
  next()
})

export const requireStaff: RequestHandler = (req, _res, next) => {
  if (!req.user) {
    next(new HttpError(401, 'Sign in to continue.'))
    return
  }
  if (req.user.role !== 'STAFF') {
    next(new HttpError(403, 'This area is limited to Shruti staff.'))
    return
  }
  next()
}
