import { join, resolve } from 'node:path'
import { mkdir, readFile, writeFile } from 'node:fs/promises'

const STORAGE_DIR = resolve(process.cwd(), '.storage')
const PHOTOS_DIR = join(STORAGE_DIR, 'photos')
const SESSION_FILE = join(STORAGE_DIR, 'session.json')

export interface SessionState {
  photoNames: string[]
  statuses: Record<string, 'keep' | 'reject'>
  currentIndex: number
  folderPath: string
}

export function getStorageDir() { return STORAGE_DIR }
export function getPhotosDir() { return PHOTOS_DIR }
export function getSessionFile() { return SESSION_FILE }

export async function ensureStorageDirs() {
  await mkdir(PHOTOS_DIR, { recursive: true })
}

export async function readSession(): Promise<SessionState | null> {
  try {
    const data = await readFile(SESSION_FILE, 'utf-8')
    return JSON.parse(data)
  } catch {
    return null
  }
}

export async function writeSession(state: SessionState) {
  await ensureStorageDirs()
  await writeFile(SESSION_FILE, JSON.stringify(state), 'utf-8')
}
