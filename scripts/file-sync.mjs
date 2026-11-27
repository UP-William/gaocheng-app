import { chromium } from 'playwright-core'
import fs from 'node:fs'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const OUT = 'shots'
const buf = fs.readFileSync('shots/01-login.png')

const browser = await chromium.launch({ executablePath: EDGE, headless: true })
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })
page.on('pageerror', (e) => console.log('[pageerror]', e.message))
page.on('console', (m) => {
  if (m.type() === 'error') console.log('[console.error]', m.text().slice(0, 200))
})

await page.goto('http://127.0.0.1:8787', { waitUntil: 'networkidle' })
await page.getByText('先以游客身份逛逛').click()
await page.waitForTimeout(1800)
await page.getByText('品牌视觉升级 · 客户').first().click()
await page.waitForTimeout(1200)

const inputs = page.locator('input[type=file]')
console.log('file inputs:', await inputs.count())

// 过程图上传
await inputs.nth(0).setInputFiles({ name: '过程图-网页上传.png', mimeType: 'image/png', buffer: buf })
await page.waitForTimeout(1500)
// 文件上传
await inputs.nth(1).setInputFiles({ name: '交付预览.png', mimeType: 'image/png', buffer: buf })
await page.waitForTimeout(1500)
const text = await page.locator('body').innerText()
console.log('has file:', text.includes('交付预览.png'), '| has img:', text.includes('过程图 4'))
await page.screenshot({ path: `${OUT}/web-uploaded.png` })

await page.goto('http://127.0.0.1:8787/#/me', { waitUntil: 'networkidle' })
await page.waitForTimeout(800)
await page.getByRole('button', { name: /立即同步/ }).click()
await page.waitForTimeout(3000)
const meText = await page.locator('body').innerText()
console.log('sync:', meText.split('\n').find((l) => l.includes('同步完成') || l.includes('失败')))

await browser.close()
