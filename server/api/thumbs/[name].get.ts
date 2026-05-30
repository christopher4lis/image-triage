import { readFile, writeFile, stat, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import sharp from 'sharp'
import { getPhotosDir, getStorageDir } from '../../utils/storage'

const THUMB_SIZE = 400
const thumbsDir = join(getStorageDir(), 'thumbs')

export default defineEventHandler(async (event) => {
  const name = getRouterParam(event, 'name')
  if (!name) throw createError({ statusCode: 400, message: 'Missing filename' })

  await mkdir(thumbsDir, { recursive: true })

  const thumbPath = join(thumbsDir, name.replace(/\.[^.]+$/, '.webp'))

  try {
    const cached = await readFile(thumbPath)
    setResponseHeader(event, 'content-type', 'image/webp')
    setResponseHeader(event, 'cache-control', 'public, max-age=31536000, immutable')
    return cached
  } catch {}

  const srcPath = join(getPhotosDir(), name)
  try {
    await stat(srcPath)
  } catch {
    throw createError({ statusCode: 404, message: 'Photo not found' })
  }

  const thumb = await sharp(srcPath)
    .resize(THUMB_SIZE, THUMB_SIZE, { fit: 'cover' })
    .webp({ quality: 75 })
    .toBuffer()

  writeFile(thumbPath, thumb).catch(() => {})

  setResponseHeader(event, 'content-type', 'image/webp')
  setResponseHeader(event, 'cache-control', 'public, max-age=31536000, immutable')
  return thumb
})
