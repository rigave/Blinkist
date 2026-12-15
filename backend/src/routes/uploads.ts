import { Router } from 'express'
import { env } from '../env.js'
import { asyncHandler, HttpError, parseBody } from '../http.js'
import { requireAuth, requireStaff } from '../middleware/auth.js'
import { audioUploadSchema } from '../schemas.js'
import {
  audioExtensionFor,
  audioStorageConfigured,
  deleteAudioObject,
  isAudioKey,
  maxAudioBytes,
  signAudioUpload,
} from '../storage/audio.js'

export const uploadRoutes = Router()

uploadRoutes.use(requireAuth, requireStaff)

uploadRoutes.get('/status', (_req, res) => {
  res.json({ configured: audioStorageConfigured(), maxBytes: maxAudioBytes() })
})

/**
 * Hands the browser a short-lived PUT URL. The file never passes through the
 * API, so a 40 MB chapter cannot exhaust the instance's memory or the 1 MB
 * JSON body limit.
 */
uploadRoutes.post(
  '/audio',
  asyncHandler(async (req, res) => {
    const body = parseBody(audioUploadSchema, req.body)

    if (!audioStorageConfigured()) {
      throw new HttpError(503, 'Audio storage is not configured yet. Add the R2 settings to enable uploads.')
    }
    if (!audioExtensionFor(body.contentType)) {
      throw new HttpError(415, 'Upload an MP3, M4A, AAC, WAV, OGG or WebM file.')
    }
    if (body.size > maxAudioBytes()) {
      throw new HttpError(413, `Keep chapter audio under ${env.AUDIO_MAX_UPLOAD_MB} MB.`)
    }

    const ticket = await signAudioUpload({
      bookId: body.bookId?.trim() || 'drafts',
      contentType: body.contentType,
    })

    res.status(201).json({ ...ticket, fileName: body.fileName })
  }),
)

uploadRoutes.delete(
  '/audio',
  asyncHandler(async (req, res) => {
    const key = typeof req.query.key === 'string' ? req.query.key.trim() : ''
    if (!key || !isAudioKey(key)) throw new HttpError(400, 'Pass the stored audio key.')

    await deleteAudioObject(key)
    res.status(204).end()
  }),
)
