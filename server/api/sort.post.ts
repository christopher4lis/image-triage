import { mkdir, rename, stat } from 'node:fs/promises'
import { join, resolve } from 'node:path'

async function findFile(fileName: string, searchDirs: string[]): Promise<string | null> {
  for (const dir of searchDirs) {
    try {
      const candidate = join(dir, fileName)
      await stat(candidate)
      return candidate
    } catch {}
  }
  return null
}

async function moveToSubdir(
  files: string[],
  destDir: string,
  searchDirs: string[]
) {
  await mkdir(destDir, { recursive: true })
  let moved = 0
  let failed = 0

  for (const file of files) {
    const dest = join(destDir, file)

    try {
      await stat(dest)
      moved++
      continue
    } catch {}

    const src = await findFile(file, searchDirs)
    if (!src) {
      failed++
      continue
    }

    try {
      await rename(src, dest)
      moved++
    } catch {
      failed++
    }
  }

  return { dir: destDir, moved, failed }
}

export default defineEventHandler(async (event) => {
  const body = await readBody<{
    folderPath: string
    keepFiles: string[]
    rejectFiles: string[]
  }>(event)

  if (!body.folderPath) {
    throw createError({ statusCode: 400, message: 'folderPath is required' })
  }

  const folder = resolve(body.folderPath)
  const selectedDir = join(folder, 'selected')
  const rejectedDir = join(folder, 'rejected')
  const searchDirs = [folder, selectedDir, rejectedDir]

  const selected = await moveToSubdir(body.keepFiles ?? [], selectedDir, searchDirs)
  const rejected = await moveToSubdir(body.rejectFiles ?? [], rejectedDir, searchDirs)

  return { selected, rejected }
})
