import { chromium } from 'playwright-core'
import fs from 'node:fs'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const OUT = 'shots'
fs.mkdirSync(OUT, { recursive: true })

const browser = await chromium.launch({ executablePath: EDGE, headless: true })
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') console.log('[console]', m.type(), m.text().slice(0, 300))
})
page.on('pageerror', (e) => console.log('[pageerror]', e.message))

await page.goto('http://127.0.0.1:8787', { waitUntil: 'networkidle' })
await page.waitForTimeout(700)
await page.screenshot({ path: `${OUT}/01-login.png` })
console.log('title:', await page.title())
console.log('login text:', (await page.locator('body').innerText()).slice(0, 200).replace(/\n/g, ' | '))

// 游客进入
const guest = page.getByText('先以游客身份逛逛', { exact: false })
if (await guest.count()) {
  await guest.first().click()
} else {
  console.log('guest button not found')
}
await page.waitForTimeout(1500)
await page.screenshot({ path: `${OUT}/02-home.png` })
console.log('home text:', (await page.locator('body').innerText()).slice(0, 400).replace(/\n/g, ' | '))

await browser.close()
