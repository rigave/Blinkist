import { Prisma } from '@prisma/client'
import type { NextFunction, Request, RequestHandler, Response } from 'express'
import { ZodError, type ZodTypeAny, type z } from 'zod'

declare global {
  namespace Express {
    interface Request {
      /** Raw request bytes, retained for provider signature checks. */
      rawBody?: Buffer
    }
  }
}

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
    this.name = 'HttpError'
  }
}

export function asyncHandler(handler: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler {
  return (req, res, next) => {
    handler(req, res, next).catch(next)
  }
}

export function parseBody<T extends ZodTypeAny>(schema: T, value: unknown): z.infer<T> {
  const result = schema.safeParse(value)
  if (!result.success) {
    const issue = result.error.issues[0]
    const where = issue?.path.length ? `${issue.path.join('.')}: ` : ''
    throw new HttpError(400, `${where}${issue?.message ?? 'Invalid request body'}`)
  }
  return result.data
}

export function notFound(req: Request, res: Response) {
  res.status(404).json({ error: `No route for ${req.method} ${req.path}` })
}

export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (error instanceof HttpError) {
    res.status(error.status).json({ error: error.message })
    return
  }
  if (error instanceof ZodError) {
    res.status(400).json({ error: error.issues[0]?.message ?? 'Invalid request' })
    return
  }
  if (error instanceof SyntaxError && 'body' in error) {
    res.status(400).json({ error: 'Invalid JSON body.' })
    return
  }
  if (isPayloadTooLarge(error)) {
    res.status(413).json({ error: 'That request is too large.' })
    return
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    res.status(prismaStatus(error)).json({ error: prismaMessage(error) })
    return
  }
  if (error instanceof Prisma.PrismaClientValidationError) {
    res.status(400).json({ error: 'That request does not match the catalogue shape.' })
    return
  }
  if (error instanceof Prisma.PrismaClientInitializationError) {
    console.error('Database unavailable', error.message)
    res.status(503).json({ error: 'The archive database is unavailable. Try again shortly.' })
    return
  }

  console.error(error)
  res.status(500).json({ error: 'Something went wrong.' })
}

function isPayloadTooLarge(error: unknown) {
  return (
    typeof error === 'object' &&
    error !== null &&
    'type' in error &&
    (error as { type?: string }).type === 'entity.too.large'
  )
}

function prismaStatus(error: Prisma.PrismaClientKnownRequestError) {
  switch (error.code) {
    case 'P2002':
      return 409
    case 'P2025':
      return 404
    case 'P2003':
      return 409
    case 'P1001':
    case 'P1002':
    case 'P1017':
      return 503
    default:
      return 400
  }
}

function prismaMessage(error: Prisma.PrismaClientKnownRequestError) {
  switch (error.code) {
    case 'P2002': {
      const field = Array.isArray(error.meta?.target) ? error.meta.target.join(', ') : 'value'
      return `That ${field} is already in use.`
    }
    case 'P2025':
      return 'That record no longer exists.'
    case 'P2003':
      return 'That record is still connected to something else.'
    case 'P1001':
    case 'P1002':
    case 'P1017':
      return 'The archive database is unavailable. Try again shortly.'
    default:
      console.error('Prisma request failed', error.code, error.meta)
      return 'The catalogue could not complete that change.'
  }
}
