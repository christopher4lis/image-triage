import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ensureStorageDirs, getPhotosDir, readSession, writeSession } from '../utils/storage'

export default defineEventHandler(async (event) => {
  await ensureStorageDirs()
  const photosDir = getPhotosDir()

  const formData = await readMultipartFormData(event)
  if (!formData || formData.length === 0) {
    throw createError({ statusCode: 400, message: 'No files uploaded' })
  }

  const newNames: string[] = []
  for (const file of formData) {
    if (!file.filename || !file.data) continue
    const dest = join(photosDir, file.filename)
    await writeFile(dest, file.data)
    newNames.push(file.filename)
  }

  const existing = await readSession()
  const allNames = new Set(existing?.photoNames ?? [])
  for (const n of newNames) allNames.add(n)
  const sorted = [...allNames].sort((a, b) => a.localeCompare(b))

  await writeSession({
    photoNames: sorted,
    statuses: existing?.statuses ?? {},
    currentIndex: existing?.currentIndex ?? 0,
    folderPath: existing?.folderPath ?? ''
  })

  return { uploaded: newNames.length, photoNames: sorted }
})
