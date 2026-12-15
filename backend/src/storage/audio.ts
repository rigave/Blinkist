import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { env } from '../env.js'
import { HttpError } from '../http.js'
import { buildAudioKey, isAudioKey } from './audio-keys.js'

export { audioExtensionFor, buildAudioKey, isAudioKey } from './audio-keys.js'

export const maxAudioBytes = () => env.AUDIO_MAX_UPLOAD_MB * 1024 * 1024

export function audioStorageConfigured() {
  return Boolean(
    env.R2_ACCOUNT_ID && env.R2_ACCESS_KEY_ID && env.R2_SECRET_ACCESS_KEY && env.R2_BUCKET,
  )
}

let client: S3Client | null = null

function s3() {
  if (!audioStorageConfigured()) {
    throw new HttpError(503, 'Audio storage is not configured yet. Add the R2 settings to enable uploads.')
  }
  if (!client) {
    client = new S3Client({
      region: 'auto',
      endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      forcePathStyle: true,
      credentials: {
        accessKeyId: env.R2_ACCESS_KEY_ID,
        secretAccessKey: env.R2_SECRET_ACCESS_KEY,
      },
    })
  }
  return client
}

export type UploadTicket = {
  uploadUrl: string
  key: string
  expiresIn: number
  maxBytes: number
}

export async function signAudioUpload(input: {
  bookId: string
  contentType: string
}): Promise<UploadTicket> {
  const key = buildAudioKey(input.bookId, input.contentType)
  const expiresIn = 15 * 60

  const uploadUrl = await getSignedUrl(
    s3(),
    new PutObjectCommand({
      Bucket: env.R2_BUCKET,
      Key: key,
      ContentType: input.contentType.trim().toLowerCase(),
    }),
    { expiresIn },
  )

  return { uploadUrl, key, expiresIn, maxBytes: maxAudioBytes() }
}

export async function signAudioPlayback(key: string) {
  if (!isAudioKey(key)) throw new HttpError(404, 'This chapter has no audio yet.')

  const expiresIn = env.AUDIO_URL_TTL_SECONDS
  const url = await getSignedUrl(
    s3(),
    new GetObjectCommand({ Bucket: env.R2_BUCKET, Key: key }),
    { expiresIn },
  )

  return { url, expiresIn }
}

export async function deleteAudioObject(key: string) {
  if (!isAudioKey(key)) return
  await s3().send(new DeleteObjectCommand({ Bucket: env.R2_BUCKET, Key: key }))
}
