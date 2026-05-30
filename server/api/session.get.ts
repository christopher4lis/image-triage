import { readSession } from '../utils/storage'

export default defineEventHandler(async () => {
  const session = await readSession()
  return session ?? { photoNames: [], statuses: {}, currentIndex: 0, folderPath: '' }
})
