import { rm } from 'node:fs/promises'
import { getStorageDir } from '../utils/storage'

export default defineEventHandler(async () => {
  try {
    await rm(getStorageDir(), { recursive: true, force: true })
  } catch {}
  return { ok: true }
})
