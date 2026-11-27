// 独立联动验证：网页端新建项目 → 同步到服务端，打印服务端应有的项目数。
// 手机端随后点「立即同步」后，项目数应等于 EXPECT_PROJECTS。
import { chromium } from 'playwright-core'
import fs from 'node:fs'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const OUT = 'shots'
const BASE = 'http://127.0.0.1:8787'
const title = `联动复测 ${new Date().toLocaleTimeString('zh-CN', { hour12: false })}`

const browser = await chromium.launch({ executablePath: EDGE, headless: true })
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })
page.on('pageerror', (e) => console.log('[pageerror]', e.message))

await page.goto(BASE, { waitUntil: 'networkidle' })
await page.getByText('先以游客身份逛逛').click()
await page.waitForTimeout(1800)

await page.getByLabel('新建项目').click()
await page.waitForTimeout(600)
await page.getByPlaceholder('例：竹编灯具 · 毕业设计').fill(title)
await page.getByRole('button', { name: /创建项目/ }).click()
await page.waitForTimeout(1500)

await page.goto(`${BASE}/#/me`, { waitUntil: 'networkidle' })
await page.waitForTimeout(800)
await page.getByRole('button', { name: /立即同步/ }).click()
await page.waitForTimeout(2500)
const meText = await page.locator('body').innerText()
const msg = meText.split('\n').find((l) => l.includes('同步完成') || l.includes('失败')) || '(no message)'
await page.screenshot({ path: `${OUT}/verify-web.png` })

const state = await (await fetch(`${BASE}/api/sync/GAOCHENG`)).json()
const hit = (state.projects || []).find((p) => p.title === title && !p.deleted)
const result = {
  title,
  webMessage: msg,
  serverProjects: (state.projects || []).filter((p) => !p.deleted).length,
  serverImages: (state.images || []).filter((i) => !i.deleted).length,
  serverFiles: (state.files || []).filter((f) => !f.deleted).length,
  projectOnServer: Boolean(hit),
}
fs.writeFileSync(`${OUT}/verify-sync.json`, JSON.stringify(result, null, 2))
console.log(JSON.stringify(result, null, 2))
console.log(result.projectOnServer ? `PASS web->server, EXPECT_PROJECTS=${result.serverProjects}` : 'FAIL project missing')
await browser.close()
