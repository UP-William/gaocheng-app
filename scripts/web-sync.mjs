import { chromium } from 'playwright-core'
import fs from 'node:fs'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const OUT = 'shots'
fs.mkdirSync(OUT, { recursive: true })
const NAME = '网页端联动测试 · 11/23'

const browser = await chromium.launch({ executablePath: EDGE, headless: true })
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })
page.on('pageerror', (e) => console.log('[pageerror]', e.message))
page.on('console', (m) => {
  if (m.type() === 'error') console.log('[console.error]', m.text().slice(0, 200))
})

await page.goto('http://127.0.0.1:8787', { waitUntil: 'networkidle' })
await page.getByText('先以游客身份逛逛').click()
await page.waitForTimeout(1800)

await page.getByLabel('新建项目').click()
await page.waitForTimeout(600)
await page.getByPlaceholder('例：竹编灯具 · 毕业设计').fill(NAME)
await page.screenshot({ path: `${OUT}/web-new.png` })
await page.getByRole('button', { name: /创建项目/ }).click()
await page.waitForTimeout(1800)
console.log('after create:', page.url())
await page.screenshot({ path: `${OUT}/web-project.png` })

await page.goto('http://127.0.0.1:8787/#/me', { waitUntil: 'networkidle' })
await page.waitForTimeout(800)
await page.getByRole('button', { name: /立即同步/ }).click()
await page.waitForTimeout(2500)
const text = await page.locator('body').innerText()
const line = text.split('\n').find((l) => l.includes('同步完成') || l.includes('同步失败') || l.includes('连不上'))
console.log('sync result:', line || '(no message)')
await page.screenshot({ path: `${OUT}/web-synced.png`, fullPage: true })

await browser.close()
