import { stat } from 'node:fs/promises'
import { join, dirname } from 'node:path'
import { homedir } from 'node:os'
import { execSync } from 'node:child_process'

export default defineEventHandler(async (event) => {
  const body = await readBody<{ folderName?: string; fileNames?: string[] }>(event)

  const home = homedir()

  if (body.folderName) {
    const searchRoots = [
      join(home, 'Pictures'),
      join(home, 'Desktop'),
      join(home, 'Downloads'),
      join(home, 'Documents'),
      home,
      join(home, 'Dropbox'),
      join(home, 'Library', 'CloudStorage'),
    ]

    for (const root of searchRoots) {
      const candidate = join(root, body.folderName)
      try {
        const s = await stat(candidate)
        if (s.isDirectory()) return { found: true, path: candidate }
      } catch {}
    }
  }

  if (body.fileNames?.length) {
    const name = body.fileNames[0]
    try {
      const result = execSync(
        `mdfind -name "${name.replace(/"/g, '')}" 2>/dev/null | head -5`,
        { encoding: 'utf-8', timeout: 3000 }
      ).trim()
      if (result) {
        const lines = result.split('\n')
        for (const line of lines) {
          if (line.endsWith('/' + name)) {
            return { found: true, path: dirname(line) }
          }
        }
      }
    } catch {}
  }

  return { found: false, path: '' }
})
