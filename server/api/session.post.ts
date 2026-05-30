import { readSession, writeSession } from '../utils/storage'

export default defineEventHandler(async (event) => {
  const body = await readBody<{
    statuses?: Record<string, 'keep' | 'reject'>
    currentIndex?: number
    folderPath?: string
  }>(event)

  const existing = await readSession()
  if (!existing) {
    throw createError({ statusCode: 404, message: 'No active session' })
  }

  if (body.statuses !== undefined) existing.statuses = body.statuses
  if (body.currentIndex !== undefined) existing.currentIndex = body.currentIndex
  if (body.folderPath !== undefined) existing.folderPath = body.folderPath

  await writeSession(existing)
  return { ok: true }
})
