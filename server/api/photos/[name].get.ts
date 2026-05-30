import { readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { getPhotosDir } from '../../utils/storage'

const MIME: Record<string, string> = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png',
  gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp',
  tiff: 'image/tiff', heic: 'image/heic', avif: 'image/avif'
}

export default defineEventHandler(async (event) => {
  const name = getRouterParam(event, 'name')
  if (!name) throw createError({ statusCode: 400, message: 'Missing filename' })

  const filePath = join(getPhotosDir(), name)

  try {
    await stat(filePath)
  } catch {
    throw createError({ statusCode: 404, message: 'Photo not found' })
  }

  const ext = name.split('.').pop()?.toLowerCase() ?? ''
  const contentType = MIME[ext] || 'application/octet-stream'

  const data = await readFile(filePath)
  setResponseHeader(event, 'content-type', contentType)
  setResponseHeader(event, 'cache-control', 'public, max-age=31536000, immutable')
  return data
})
