import { chromium } from 'playwright-core'
import fs from 'node:fs'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const OUT = 'shots'
fs.mkdirSync(OUT, { recursive: true })

const browser = await chromium.launch({ executablePath: EDGE, headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
page.on('pageerror', (e) => console.log('[pageerror]', e.message))
await page.goto('http://127.0.0.1:8787', { waitUntil: 'networkidle' })
await page.getByText('先以游客身份逛逛').click()
await page.waitForTimeout(1800)
await page.screenshot({ path: `${OUT}/desktop-home.png` })
console.log('home:', (await page.locator('body').innerText()).slice(0, 200).replace(/\n/g, ' | '))

const card = page.getByText('品牌视觉升级 · 客户').first()
if (await card.count()) {
  await card.click()
  await page.waitForTimeout(1000)
  await page.screenshot({ path: `${OUT}/desktop-project.png` })
}
await browser.close()
