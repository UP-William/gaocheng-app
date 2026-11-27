import express from 'express'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA = path.join(__dirname, 'data')
const DIST = path.join(__dirname, '..', 'dist')
const PORT = Number(process.env.PORT || 8787)

fs.mkdirSync(DATA, { recursive: true })

const app = express()
app.use(express.json({ limit: '80mb' }))
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS')
  if (req.method === 'OPTIONS') return res.sendStatus(204)
  next()
})

const validCode = (c) => /^[A-Z0-9]{4,12}$/.test(c)

function dirFor(code) {
  const d = path.join(DATA, code)
  fs.mkdirSync(path.join(d, 'files'), { recursive: true })
  return d
}

function readState(code) {
  const file = path.join(dirFor(code), 'state.json')
  if (!fs.existsSync(file)) return { projects: [], images: [], files: [] }
  try {
    const raw = JSON.parse(fs.readFileSync(file, 'utf8'))
    return { projects: raw.projects || [], images: raw.images || [], files: raw.files || [] }
  } catch {
    return { projects: [], images: [], files: [] }
  }
}

function writeState(code, state) {
  const dir = dirFor(code)
  const file = path.join(dir, 'state.json')
  const tmp = file + '.tmp'
  fs.writeFileSync(tmp, JSON.stringify(state))
  fs.renameSync(tmp, file)
}

function mergeArray(local = [], remote = []) {
  const map = new Map()
  for (const row of [...local, ...remote]) {
    if (!row || !row.id) continue
    const prev = map.get(row.id)
    if (!prev || (row.updatedAt || 0) >= (prev.updatedAt || 0)) map.set(row.id, row)
  }
  return [...map.values()]
}

function withBlobFlag(code, files) {
  return files.map((f) => ({
    ...f,
    hasBlob: fs.existsSync(path.join(dirFor(code), 'files', f.id + '.bin')),
  }))
}

function lanAddresses() {
  const out = []
  for (const list of Object.values(os.networkInterfaces())) {
    for (const ni of list || []) {
      if (ni.family === 'IPv4' && !ni.internal) out.push(ni.address)
    }
  }
  return out
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, app: 'gaocheng', version: 1, port: PORT, lan: lanAddresses() })
})

app.get('/api/info', (_req, res) => {
  res.json({
    ok: true,
    lan: lanAddresses().map((ip) => `http://${ip}:${PORT}`),
    local: `http://127.0.0.1:${PORT}`,
  })
})

app.get('/api/sync/:code', (req, res) => {
  const code = String(req.params.code).toUpperCase()
  if (!validCode(code)) return res.status(400).json({ error: 'bad code' })
  const state = readState(code)
  res.json({ ...state, files: withBlobFlag(code, state.files) })
})

app.post('/api/sync/:code', (req, res) => {
  const code = String(req.params.code).toUpperCase()
  if (!validCode(code)) return res.status(400).json({ error: 'bad code' })
  const state = readState(code)
  const incoming = req.body || {}
  const merged = {
    projects: mergeArray(state.projects, incoming.projects),
    images: mergeArray(state.images, incoming.images),
    files: mergeArray(state.files, incoming.files),
  }
  writeState(code, merged)
  res.json({ ...merged, files: withBlobFlag(code, merged.files) })
})

app.put('/api/file/:code/:id', express.raw({ type: '*/*', limit: '120mb' }), (req, res) => {
  const code = String(req.params.code).toUpperCase()
  if (!validCode(code)) return res.status(400).json({ error: 'bad code' })
  const id = String(req.params.id)
  if (!/^[A-Za-z0-9_-]{6,80}$/.test(id)) return res.status(400).json({ error: 'bad id' })
  const dir = dirFor(code)
  fs.writeFileSync(path.join(dir, 'files', id + '.bin'), req.body || Buffer.alloc(0))
  const state = readState(code)
  const rec = state.files.find((f) => f.id === id)
  if (rec) {
    rec.hasBlob = true
    writeState(code, state)
  }
  res.json({ ok: true, size: (req.body || Buffer.alloc(0)).length })
})

app.get('/api/file/:code/:id', (req, res) => {
  const code = String(req.params.code).toUpperCase()
  const id = String(req.params.id)
  const file = path.join(dirFor(code), 'files', id + '.bin')
  if (!fs.existsSync(file)) return res.status(404).send('not found')
  const state = readState(code)
  const rec = state.files.find((f) => f.id === id)
  if (rec?.mime) res.type(rec.mime)
  res.sendFile(file)
})

if (fs.existsSync(DIST)) {
  app.use(express.static(DIST))
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next()
    res.sendFile(path.join(DIST, 'index.html'))
  })
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n  稿程 sync server  http://127.0.0.1:${PORT}`)
  for (const ip of lanAddresses()) console.log(`  局域网 / Wi-Fi   http://${ip}:${PORT}`)
  console.log(`  数据目录        ${DATA}\n`)
})
