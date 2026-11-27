import Dexie, { type Table } from 'dexie'
import type { FileRec, ImageRec, Project, Snapshot, User } from './types'
import { STAGES } from './types'

export class DB extends Dexie {
  users!: Table<User, string>
  projects!: Table<Project, string>
  images!: Table<ImageRec, string>
  files!: Table<FileRec, string>
  kv!: Table<{ key: string; value: unknown }, string>

  constructor() {
    super('gaocheng')
    this.version(1).stores({
      users: 'id, username, guest',
      projects: 'id, updatedAt, status, deadline',
      images: 'id, projectId, updatedAt',
      files: 'id, projectId, updatedAt',
      kv: 'key',
    })
  }
}

export const db = new DB()

export const uid = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36)

export const now = () => Date.now()

export const clamp = (n: number, a = 0, b = 100) => Math.max(a, Math.min(b, n))

export function emptyStages() {
  return STAGES.map(() => ({ done: false }) as { done: boolean })
}

export function newProject(input: {
  title: string
  deadline: string
  tone?: number
  estimate?: number
  note?: string
}): Project {
  const t = now()
  return {
    id: uid(),
    title: input.title.trim(),
    tone: input.tone ?? Math.floor(Math.random() * 6),
    stages: emptyStages(),
    progressMode: 'auto',
    deadline: input.deadline,
    estimate: input.estimate,
    note: input.note ?? '',
    status: 'active',
    createdAt: t,
    updatedAt: t,
  }
}

export function autoProgress(p: Project) {
  return Math.round((p.stages.filter((s) => s.done).length / 5) * 100)
}

export function progressOf(p: Project) {
  return p.progressMode === 'manual' ? clamp(p.manualProgress ?? autoProgress(p)) : autoProgress(p)
}

export function currentStage(p: Project) {
  const i = p.stages.findIndex((s) => !s.done)
  return i === -1 ? 4 : i
}

export function doneCount(p: Project) {
  return p.stages.filter((s) => s.done).length
}

export async function touchProject(id: string, patch: Partial<Project>) {
  await db.projects.update(id, { ...patch, updatedAt: now() })
}

export async function softDeleteProject(id: string) {
  const t = now()
  await db.transaction('rw', db.projects, db.images, db.files, async () => {
    await db.projects.update(id, { deleted: true, updatedAt: t })
    await db.images.where('projectId').equals(id).modify({ deleted: true, updatedAt: t })
    await db.files.where('projectId').equals(id).modify({ deleted: true, updatedAt: t })
  })
}

export async function exportSnapshot(): Promise<Snapshot> {
  const [projects, images, files] = await Promise.all([
    db.projects.toArray(),
    db.images.toArray(),
    db.files.toArray(),
  ])
  return {
    projects,
    images,
    files: files.map(({ blob: _blob, ...meta }) => meta),
  }
}

export async function importSnapshot(snap: Partial<Snapshot>) {
  const projects = snap.projects ?? []
  const images = snap.images ?? []
  const files = snap.files ?? []
  await db.transaction('rw', db.projects, db.images, db.files, async () => {
    for (const p of projects) {
      const old = await db.projects.get(p.id)
      if (!old || (p.updatedAt ?? 0) >= (old.updatedAt ?? 0)) await db.projects.put(p)
    }
    for (const im of images) {
      const old = await db.images.get(im.id)
      if (!old || (im.updatedAt ?? 0) >= (old.updatedAt ?? 0)) await db.images.put(im)
    }
    for (const f of files) {
      const old = await db.files.get(f.id)
      if (!old || (f.updatedAt ?? 0) >= (old.updatedAt ?? 0)) {
        await db.files.put({ ...f, blob: old?.blob })
      }
    }
  })
}

export async function storageUsage() {
  const [imgs, fls] = await Promise.all([db.images.toArray(), db.files.toArray()])
  let bytes = 0
  for (const i of imgs) bytes += i.data.length * 0.75
  for (const f of fls) bytes += f.size || 0
  return bytes
}

export function fmtBytes(n: number) {
  if (n < 1024) return `${Math.round(n)} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  if (n < 1024 * 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)} MB`
  return `${(n / 1024 / 1024 / 1024).toFixed(2)} GB`
}
