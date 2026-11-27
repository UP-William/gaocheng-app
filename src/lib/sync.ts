import { Capacitor } from '@capacitor/core'
import { db, exportSnapshot, importSnapshot } from './db'
import type { FileRec, Snapshot } from './types'

const URL_KEY = 'gc_server'
const CODE_KEY = 'gc_sync_code'
const LAST_KEY = 'gc_last_sync'

export function isNative() {
  try {
    return Capacitor.isNativePlatform()
  } catch {
    return false
  }
}

export function getServerUrl(): string {
  const saved = localStorage.getItem(URL_KEY)
  if (saved) return saved.replace(/\/+$/, '')
  if (isNative()) return 'http://127.0.0.1:8787'
  return window.location.origin
}

export function saveServerUrl(url: string) {
  const clean = url.trim().replace(/\/+$/, '')
  if (clean) localStorage.setItem(URL_KEY, clean)
  else localStorage.removeItem(URL_KEY)
}

/** 默认工作区码固定，手机与网页无需配置即可互通；用户可改成自己的私有码 */
export function getSyncCode(): string {
  let code = localStorage.getItem(CODE_KEY)
  if (!code) {
    code = 'GAOCHENG'
    localStorage.setItem(CODE_KEY, code)
  }
  return code
}

export function saveSyncCode(code: string) {
  localStorage.setItem(CODE_KEY, code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12))
}

export function lastSyncAt(): number {
  return Number(localStorage.getItem(LAST_KEY) || 0)
}

export async function probe(base: string, timeout = 2500): Promise<{ ok: boolean; lan?: string[] }> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeout)
  try {
    const res = await fetch(`${base}/api/health`, { signal: ctrl.signal, cache: 'no-store' })
    if (!res.ok) return { ok: false }
    return await res.json()
  } catch {
    return { ok: false }
  } finally {
    clearTimeout(timer)
  }
}

export async function autoDetect(): Promise<string | null> {
  const saved = localStorage.getItem(URL_KEY)?.replace(/\/+$/, '')
  const candidates = [saved, getServerUrl(), 'http://127.0.0.1:8787', 'http://localhost:8787'].filter(
    (x, i, arr): x is string => !!x && arr.indexOf(x) === i,
  )
  for (const c of candidates) {
    const r = await probe(c)
    if (r.ok) return c
  }
  return null
}

export interface SyncResult {
  ok: boolean
  projects: number
  images: number
  files: number
  uploaded: number
  downloaded: number
  server: string
}

export async function syncNow(): Promise<SyncResult> {
  const base = getServerUrl()
  const code = getSyncCode()
  const health = await probe(base)
  if (!health.ok) throw new Error(`连不上服务器 ${base}，检查地址、Wi-Fi 或 USB 反向代理`)

  const local = await exportSnapshot()
  const res = await fetch(`${base}/api/sync/${code}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(local),
  })
  if (!res.ok) throw new Error(`同步失败（HTTP ${res.status}）`)
  const merged = (await res.json()) as Snapshot
  await importSnapshot(merged)

  let uploaded = 0
  let downloaded = 0

  const remoteIds = new Set((merged.files || []).filter((f) => f.hasBlob).map((f) => f.id))
  const locals = await db.files.toArray()

  for (const f of locals) {
    if (f.deleted || !f.blob || remoteIds.has(f.id)) continue
    const r = await fetch(`${base}/api/file/${code}/${f.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/octet-stream' },
      body: f.blob,
    })
    if (r.ok) {
      uploaded++
      await db.files.update(f.id, { remote: true })
    }
  }

  const after = await db.files.toArray()
  for (const f of after) {
    if (f.deleted || f.blob || !remoteIds.has(f.id)) continue
    const r = await fetch(`${base}/api/file/${code}/${f.id}`)
    if (r.ok) {
      const blob = await r.blob()
      await db.files.update(f.id, { blob, remote: true })
      downloaded++
    }
  }

  localStorage.setItem(LAST_KEY, String(Date.now()))
  return {
    ok: true,
    projects: merged.projects?.length ?? 0,
    images: merged.images?.length ?? 0,
    files: merged.files?.length ?? 0,
    uploaded,
    downloaded,
    server: base,
  }
}

export async function exportToFile() {
  const snap = await exportSnapshot()
  const payload = { app: 'gaocheng', version: 1, exportedAt: Date.now(), ...snap }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `gaocheng-${new Date().toISOString().slice(0, 10)}.json`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 3000)
}

export async function importFromFile(file: File) {
  const text = await file.text()
  const data = JSON.parse(text) as Snapshot
  if (!data.projects) throw new Error('不是有效的稿程数据文件')
  await importSnapshot(data)
}

export function serverHint() {
  if (isNative()) return 'USB：adb reverse 后填 http://127.0.0.1:8787；Wi-Fi：填电脑局域网地址'
  return '网页与同步服务同源；手机端要填这台电脑的局域网地址（或 USB reverse 的 127.0.0.1）'
}
