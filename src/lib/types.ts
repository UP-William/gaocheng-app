export const STAGES = [
  { key: 'sketch', name: '草图', color: '#8B5CF6' },
  { key: 'material', name: '材料', color: '#F59E0B' },
  { key: 'model', name: '建模', color: '#3B82F6' },
  { key: 'build', name: '落地', color: '#10B981' },
  { key: 'feedback', name: '反馈', color: '#EC4899' },
] as const

export type StageIndex = 0 | 1 | 2 | 3 | 4

export interface StageState {
  done: boolean
  date?: string
  note?: string
}

export interface Project {
  id: string
  title: string
  tone: number
  cover?: string
  stages: StageState[]
  progressMode: 'auto' | 'manual'
  manualProgress?: number
  deadline: string
  estimate?: number
  note: string
  status: 'active' | 'archived'
  createdAt: number
  updatedAt: number
  deleted?: boolean
}

export interface ImageRec {
  id: string
  projectId: string
  data: string
  stage: number
  caption?: string
  createdAt: number
  updatedAt: number
  deleted?: boolean
}

export interface FileRec {
  id: string
  projectId: string
  name: string
  size: number
  mime: string
  createdAt: number
  updatedAt: number
  deleted?: boolean
  blob?: Blob
  remote?: boolean
  hasBlob?: boolean
}

export interface User {
  id: string
  username: string
  hash?: string
  guest?: boolean
  createdAt: number
}

export interface Snapshot {
  projects: Project[]
  images: ImageRec[]
  files: FileRec[]
}
