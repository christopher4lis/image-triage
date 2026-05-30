<template>
  <div class="min-h-screen bg-zinc-950 text-zinc-200">
    <!-- Drop Zone -->
    <div
      v-if="photos.length === 0"
      class="flex items-center justify-center min-h-screen p-8 cursor-pointer relative"
      @dragenter.prevent="dragging = true"
      @dragover.prevent="dragging = true"
      @dragleave.prevent="dragging = false"
      @drop.prevent="onDrop"
    >
      <div
        class="border-3 border-dashed rounded-2xl py-20 px-16 text-center transition-all max-w-xl w-full"
        :class="dragging ? 'border-teal-400 bg-teal-400/5 scale-[1.02]' : 'border-zinc-700'"
      >
        <template v-if="uploading">
          <div class="text-6xl mb-6">⏳</div>
          <div class="text-2xl font-semibold mb-2">{{ uploadProgress }}</div>
          <div class="text-sm text-zinc-500">Saving photos to disk...</div>
        </template>
        <template v-else>
          <div class="text-6xl mb-6">📂</div>
          <div class="text-2xl font-semibold mb-2">Drop a folder of photos here</div>
          <div class="text-sm text-zinc-500">or click to select a folder</div>
          <input
            ref="fileInput"
            type="file"
            webkitdirectory
            directory
            multiple
            class="absolute inset-0 opacity-0 cursor-pointer"
            @change="onFileSelect"
          />
        </template>
      </div>
    </div>

    <!-- Photo Grid -->
    <div v-else>
      <header class="flex items-center gap-4 px-5 py-3 bg-zinc-900 border-b border-zinc-800 sticky top-0 z-10 flex-wrap">
        <h1 class="text-lg font-bold whitespace-nowrap">Photo Triage</h1>
        <div class="flex gap-3 text-sm font-semibold">
          <span class="text-emerald-400">✓ {{ keepCount }}</span>
          <span class="text-red-400">✕ {{ rejectCount }}</span>
          <span class="text-zinc-500">○ {{ unmarkedCount }}</span>
        </div>
        <button
          v-if="allMarked && !sortDone"
          :disabled="moving || !sourcePath"
          class="ml-auto px-4 py-2 bg-teal-600 hover:bg-teal-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
          @click="moveFiles"
        >
          {{ moving ? 'Sorting...' : `Sort ${keepCount} kept + ${rejectCount} rejected` }}
        </button>
        <button
          class="px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-400 text-sm font-semibold rounded-lg transition-colors"
          @click="reset"
        >
          Start Over
        </button>
      </header>

      <div v-if="!sourcePath" class="flex items-center gap-3 px-5 py-2.5 bg-amber-950/30 border-b border-zinc-800">
        <label class="text-sm font-semibold text-amber-400/80 whitespace-nowrap">Source folder not detected:</label>
        <input
          v-model="sourcePathInput"
          type="text"
          class="flex-1 px-2.5 py-1.5 border border-zinc-700 rounded-md bg-zinc-900 text-zinc-200 font-mono text-sm focus:outline-none focus:border-teal-500"
          placeholder="Paste full folder path"
          @keydown.enter="setSourcePath"
        />
        <button
          :disabled="!sourcePathInput"
          class="px-3 py-1.5 bg-teal-600 hover:bg-teal-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-md transition-colors"
          @click="setSourcePath"
        >
          Set
        </button>
      </div>
      <div v-else class="flex items-center gap-3 px-5 py-2 bg-zinc-900/50 border-b border-zinc-800">
        <span class="text-sm font-semibold text-zinc-500">Source:</span>
        <code class="text-sm text-zinc-400 bg-zinc-800 px-2 py-0.5 rounded">{{ sourcePath }}</code>
      </div>

      <div v-show="!lightboxOpen" class="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-1 p-1">
        <div
          v-for="(photo, i) in photos"
          :key="photo.name"
          class="relative aspect-square overflow-hidden cursor-pointer rounded transition-opacity"
          :class="{
            'ring-3 ring-inset ring-emerald-500': statuses[photo.name] === 'keep',
            'ring-3 ring-inset ring-red-500 opacity-50 hover:opacity-70': statuses[photo.name] === 'reject',
            'hover:opacity-90': statuses[photo.name] !== 'reject'
          }"
          @click="openLightbox(i)"
        >
          <img :src="photo.thumb" :alt="photo.name" class="w-full h-full object-cover" loading="lazy" />
          <div v-if="statuses[photo.name] === 'reject'" class="absolute top-2 right-2 w-8 h-8 rounded-full bg-red-500 text-white flex items-center justify-center font-black text-sm pointer-events-none">✕</div>
          <div v-if="statuses[photo.name] === 'keep'" class="absolute top-2 right-2 w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center font-black text-sm pointer-events-none">✓</div>
          <div class="absolute bottom-0 inset-x-0 px-2 py-1 text-[0.7rem] bg-black/70 truncate">{{ photo.name }}</div>
        </div>
      </div>
    </div>

    <!-- Lightbox -->
    <div v-if="lightboxOpen" class="fixed inset-0 bg-black/95 z-50 flex items-center justify-center" @click.self="closeLightbox">
      <button class="absolute top-4 right-5 bg-transparent border-none text-zinc-400 hover:text-white text-3xl cursor-pointer z-[51]" @click="closeLightbox">✕</button>

      <button class="absolute top-1/2 left-4 -translate-y-1/2 bg-white/10 hover:bg-white/20 border-none text-white text-5xl px-2 py-4 cursor-pointer rounded-lg z-[51]" @click="prevPhoto">‹</button>

      <div class="relative max-w-[calc(100vw-120px)] max-h-[calc(100vh-80px)] flex flex-col items-center">
        <img :src="photos[currentIndex].url" :alt="photos[currentIndex].name" class="max-w-full max-h-[calc(100vh-140px)] object-contain rounded" />
        <div class="flex justify-between w-full py-3 text-sm text-zinc-400">
          <span class="font-semibold">{{ photos[currentIndex].name }}</span>
          <span>{{ currentIndex + 1 }} / {{ photos.length }}</span>
        </div>
        <div
          v-if="currentStatus !== 'unmarked'"
          class="absolute top-5 left-5 w-16 h-16 rounded-full flex items-center justify-center font-black text-3xl pointer-events-none"
          :class="currentStatus === 'keep' ? 'bg-emerald-500/85 text-white' : 'bg-red-500/85 text-white'"
        >
          {{ currentStatus === 'keep' ? '✓' : '✕' }}
        </div>
        <div class="text-xs text-zinc-600 flex gap-1 items-center">
          <kbd class="px-1.5 py-0.5 border border-zinc-600 rounded text-zinc-400 bg-zinc-800 text-xs">N</kbd> reject
          <span class="mx-1.5">·</span>
          <kbd class="px-1.5 py-0.5 border border-zinc-600 rounded text-zinc-400 bg-zinc-800 text-xs">M</kbd> keep
          <span class="mx-1.5">·</span>
          <kbd class="px-1.5 py-0.5 border border-zinc-600 rounded text-zinc-400 bg-zinc-800 text-xs">←</kbd>
          <kbd class="px-1.5 py-0.5 border border-zinc-600 rounded text-zinc-400 bg-zinc-800 text-xs">→</kbd> navigate
          <span class="mx-1.5">·</span>
          <kbd class="px-1.5 py-0.5 border border-zinc-600 rounded text-zinc-400 bg-zinc-800 text-xs">Esc</kbd> close
        </div>
      </div>

      <button class="absolute top-1/2 right-4 -translate-y-1/2 bg-white/10 hover:bg-white/20 border-none text-white text-5xl px-2 py-4 cursor-pointer rounded-lg z-[51]" @click="nextPhoto">›</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { shallowRef } from 'vue'
import Swal from 'sweetalert2'

interface Photo {
  name: string
  url: string
  thumb: string
}

type Status = 'keep' | 'reject'

const photos = shallowRef<Photo[]>([])
const statuses = reactive<Record<string, Status>>({})
const dragging = ref(false)
const lightboxOpen = ref(false)
const currentIndex = ref(0)
const moving = ref(false)
const sortDone = ref(false)
const sourcePath = ref('')
const sourcePathInput = ref('')
const uploading = ref(false)
const uploadProgress = ref('')
const fileInput = ref<HTMLInputElement | null>(null)

const currentStatus = computed(() => {
  const p = photos.value[currentIndex.value]
  return p ? statuses[p.name] ?? 'unmarked' : 'unmarked'
})

const keepCount = computed(() => {
  let n = 0
  for (const k in statuses) if (statuses[k] === 'keep') n++
  return n
})
const rejectCount = computed(() => {
  let n = 0
  for (const k in statuses) if (statuses[k] === 'reject') n++
  return n
})
const unmarkedCount = computed(() => photos.value.length - keepCount.value - rejectCount.value)
const allMarked = computed(() => unmarkedCount.value === 0 && photos.value.length > 0)

const IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'tiff', 'heic', 'avif'])

function isImage(name: string): boolean {
  const ext = name.split('.').pop()?.toLowerCase() ?? ''
  return IMAGE_EXTENSIONS.has(ext)
}

function photoUrl(name: string): string {
  return `/api/photos/${encodeURIComponent(name)}`
}

function thumbUrl(name: string): string {
  return `/api/thumbs/${encodeURIComponent(name)}`
}

function setSourcePath() {
  if (!sourcePathInput.value) return
  sourcePath.value = sourcePathInput.value.trim()
  persistSession()
}

function persistSession() {
  const plain: Record<string, Status> = {}
  for (const k in statuses) plain[k] = statuses[k]
  $fetch('/api/session', {
    method: 'POST',
    body: { statuses: plain, currentIndex: currentIndex.value, folderPath: sourcePath.value }
  }).catch(() => {})
}

async function restoreSession() {
  try {
    const session = await $fetch<{
      photoNames: string[]
      statuses: Record<string, Status>
      currentIndex: number
      folderPath: string
    }>('/api/session')

    if (session.photoNames.length > 0) {
      photos.value = session.photoNames.map(name => ({ name, url: photoUrl(name), thumb: thumbUrl(name) }))
      triggerRef(photos)
      for (const k in statuses) delete statuses[k]
      for (const [k, v] of Object.entries(session.statuses)) statuses[k] = v
      currentIndex.value = session.currentIndex
      if (session.folderPath) {
        sourcePath.value = session.folderPath
        sourcePathInput.value = session.folderPath
      }
    }
  } catch {}
}

async function readEntries(dirEntry: FileSystemDirectoryEntry): Promise<FileSystemEntry[]> {
  const reader = dirEntry.createReader()
  const allEntries: FileSystemEntry[] = []
  let batch: FileSystemEntry[]
  do {
    batch = await new Promise((resolve, reject) => reader.readEntries(resolve, reject))
    allEntries.push(...batch)
  } while (batch.length > 0)
  return allEntries
}

function fileFromEntry(entry: FileSystemFileEntry): Promise<File> {
  return new Promise((resolve, reject) => entry.file(resolve, reject))
}

async function processEntries(entries: FileSystemEntry[]): Promise<File[]> {
  const files: File[] = []
  for (const entry of entries) {
    if (entry.isFile && isImage(entry.name)) {
      files.push(await fileFromEntry(entry as FileSystemFileEntry))
    } else if (entry.isDirectory) {
      const children = await readEntries(entry as FileSystemDirectoryEntry)
      files.push(...await processEntries(children))
    }
  }
  return files
}

async function uploadFiles(files: File[]) {
  const imageFiles = files.filter(f => isImage(f.name)).sort((a, b) => a.name.localeCompare(b.name))
  if (imageFiles.length === 0) return

  uploading.value = true
  const BATCH_SIZE = 20
  let allNames: string[] = []

  for (let i = 0; i < imageFiles.length; i += BATCH_SIZE) {
    const batch = imageFiles.slice(i, i + BATCH_SIZE)
    uploadProgress.value = `Uploading ${Math.min(i + BATCH_SIZE, imageFiles.length)} / ${imageFiles.length}...`

    const formData = new FormData()
    for (const file of batch) formData.append('files', file)

    const res = await $fetch<{ photoNames: string[] }>('/api/upload', {
      method: 'POST',
      body: formData
    })
    allNames = res.photoNames
  }
  for (const k in statuses) delete statuses[k]
  photos.value = allNames.map(name => ({ name, url: photoUrl(name), thumb: thumbUrl(name) }))
  triggerRef(photos)

  uploading.value = false
  uploadProgress.value = ''

  if (photos.value.length > 0) {
    openLightbox(0)
  }
}

async function resolveSourcePath(folderName: string, fileNames: string[]) {
  try {
    const res = await $fetch<{ found: boolean; path: string }>('/api/find-folder', {
      method: 'POST',
      body: { folderName: folderName || undefined, fileNames }
    })
    if (res.found) {
      sourcePath.value = res.path
      sourcePathInput.value = res.path
      persistSession()
    }
  } catch {}
}

async function onDrop(e: DragEvent) {
  dragging.value = false
  const items = e.dataTransfer?.items
  if (!items) return

  const entries: FileSystemEntry[] = []
  for (let i = 0; i < items.length; i++) {
    const entry = items[i].webkitGetAsEntry()
    if (entry) entries.push(entry)
  }

  let files: File[]
  let folderName = ''
  if (entries.length === 1 && entries[0].isDirectory) {
    folderName = entries[0].name
    const dirEntries = await readEntries(entries[0] as FileSystemDirectoryEntry)
    files = await processEntries(dirEntries)
  } else {
    files = await processEntries(entries)
  }
  await uploadFiles(files)
  await resolveSourcePath(folderName, files.map(f => f.name))
}

async function onFileSelect(e: Event) {
  const input = e.target as HTMLInputElement
  if (!input.files) return
  const files = Array.from(input.files)

  let folderName = ''
  const rel = files[0]?.webkitRelativePath
  if (rel) {
    const parts = rel.split('/')
    if (parts.length > 1) folderName = parts[0]
  }

  await uploadFiles(files)
  await resolveSourcePath(folderName, files.map(f => f.name))
}

function openLightbox(index: number) {
  currentIndex.value = index
  lightboxOpen.value = true
  persistSession()
}

function closeLightbox() {
  lightboxOpen.value = false
}

function nextPhoto() {
  if (currentIndex.value < photos.value.length - 1) {
    currentIndex.value++
    persistSession()
  }
}

function prevPhoto() {
  if (currentIndex.value > 0) {
    currentIndex.value--
    persistSession()
  }
}

function advanceToNext() {
  const list = photos.value
  const start = currentIndex.value
  for (let offset = 1; offset < list.length; offset++) {
    const idx = (start + offset) % list.length
    if (!statuses[list[idx].name]) {
      currentIndex.value = idx
      return
    }
  }
  if (currentIndex.value < list.length - 1) {
    currentIndex.value++
  }
}

function markReject() {
  statuses[photos.value[currentIndex.value].name] = 'reject'
  advanceToNext()
  persistSession()
}

function markKeep() {
  statuses[photos.value[currentIndex.value].name] = 'keep'
  advanceToNext()
  persistSession()
}

async function reset() {
  photos.value = []
  for (const k in statuses) delete statuses[k]
  lightboxOpen.value = false
  sortDone.value = false
  sourcePath.value = ''
  sourcePathInput.value = ''
  await $fetch('/api/session', { method: 'DELETE' }).catch(() => {})
}

async function moveFiles() {
  moving.value = true

  const keepFiles = photos.value.filter(p => statuses[p.name] === 'keep').map(p => p.name)
  const rejectFiles = photos.value.filter(p => statuses[p.name] === 'reject').map(p => p.name)

  try {
    const res = await $fetch<{
      selected: { dir: string; moved: number; failed: number }
      rejected: { dir: string; moved: number; failed: number }
    }>('/api/sort', {
      method: 'POST',
      body: { folderPath: sourcePath.value, keepFiles, rejectFiles }
    })

    const totalFailed = res.selected.failed + res.rejected.failed
    const lines: string[] = []
    if (res.selected.moved > 0) lines.push(`<span class="text-emerald-400 font-bold text-lg">${res.selected.moved}</span> photo${res.selected.moved === 1 ? '' : 's'} → <code class="bg-zinc-700 px-1.5 py-0.5 rounded text-sm">selected/</code>`)
    if (res.rejected.moved > 0) lines.push(`<span class="text-red-400 font-bold text-lg">${res.rejected.moved}</span> photo${res.rejected.moved === 1 ? '' : 's'} → <code class="bg-zinc-700 px-1.5 py-0.5 rounded text-sm">rejected/</code>`)
    if (totalFailed > 0) lines.push(`<span class="text-amber-400 font-bold text-lg">${totalFailed}</span> failed to move`)

    const dir = res.selected.dir.replace(/\/selected$/, '')

    sortDone.value = true

    const result = await Swal.fire({
      icon: 'success',
      title: 'Sorted!',
      html: `
        <div class="space-y-2 mb-3">${lines.join('<br/>')}</div>
        <div class="text-zinc-500 text-xs font-mono break-all">${dir}</div>
      `,
      showCancelButton: true,
      confirmButtonText: 'Start New Session',
      cancelButtonText: 'OK',
      background: '#18181b',
      color: '#e4e4e7',
      confirmButtonColor: '#0d9488',
      cancelButtonColor: '#3f3f46',
      customClass: {
        popup: 'rounded-xl border border-zinc-700',
      }
    })

    if (result.isConfirmed) {
      await reset()
    }
  } catch {
    await Swal.fire({
      icon: 'error',
      title: 'Sort Failed',
      text: 'Something went wrong moving files.',
      background: '#18181b',
      color: '#e4e4e7',
      confirmButtonColor: '#0d9488',
      customClass: {
        popup: 'rounded-xl border border-zinc-700',
      }
    })
  } finally {
    moving.value = false
  }
}

function onKeydown(e: KeyboardEvent) {
  if (!lightboxOpen.value) return

  if (e.key === 'Escape') {
    closeLightbox()
  } else if (e.key === 'ArrowRight') {
    e.preventDefault()
    nextPhoto()
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault()
    prevPhoto()
  } else if (e.key === 'n' || e.key === 'N') {
    e.preventDefault()
    markReject()
  } else if (e.key === 'm' || e.key === 'M') {
    e.preventDefault()
    markKeep()
  }
}

onMounted(async () => {
  window.addEventListener('keydown', onKeydown)
  await restoreSession()
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
})
</script>

<style>
.swal2-popup code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, monospace;
}
</style>
