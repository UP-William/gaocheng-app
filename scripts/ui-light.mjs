import { chromium } from 'playwright-core'
import fs from 'node:fs'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const OUT = 'shots'
fs.mkdirSync(OUT, { recursive: true })

const browser = await chromium.launch({ executablePath: EDGE, headless: true })
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))

await page.goto('http://127.0.0.1:8787', { waitUntil: 'networkidle' })
await page.getByText('先以游客身份逛逛').click()
await page.waitForTimeout(1200)
await page.screenshot({ path: `${OUT}/ui-home.png` })

// open first project
await page.getByText('品牌视觉升级 · 客户').first().click()
await page.waitForTimeout(900)
await page.screenshot({ path: `${OUT}/ui-project.png` })
const before = await page.locator('header img').first().getAttribute('src').catch(() => null)
console.log('cover before:', before ? `${before.slice(0, 30)}… len=${before.length}` : 'none')

// change cover
const chooser = page.waitForEvent('filechooser')
await page.getByText('换封面').click()
const fc = await chooser
await fc.setFiles('shots/01-login.png')
await page.waitForTimeout(2200)
const after = await page.locator('header img').first().getAttribute('src').catch(() => null)
console.log('cover after:', after ? `${after.slice(0, 30)}… len=${after.length}` : 'none')
await page.screenshot({ path: `${OUT}/ui-cover.png` })

// settings sheet showing cover control
await page.locator('header button[aria-label="项目设置"]').click()
await page.waitForTimeout(700)
await page.screenshot({ path: `${OUT}/ui-settings.png` })
const sheet = await page.locator('body').innerText()
console.log('settings has cover:', sheet.includes('项目封面'), '| restore:', sheet.includes('恢复默认'))

await page.keyboard.press('Escape')
await page.waitForTimeout(400)
await page.goto('http://127.0.0.1:8787/#/me', { waitUntil: 'networkidle' })
await page.waitForTimeout(900)
await page.screenshot({ path: `${OUT}/ui-me.png` })
console.log('me text:', (await page.locator('body').innerText()).slice(0, 160).replace(/\n/g, ' | '))
console.log('errors:', errors.length ? errors.slice(0, 3) : 'none')

// desktop
const d = await browser.newPage({ viewport: { width: 1440, height: 900 } })
await d.goto('http://127.0.0.1:8787', { waitUntil: 'networkidle' })
if (await d.getByText('先以游客身份逛逛').count()) await d.getByText('先以游客身份逛逛').click()
await d.waitForTimeout(1000)
await d.screenshot({ path: `${OUT}/ui-desktop-home.png` })
await d.getByText('品牌视觉升级 · 客户').first().click()
await d.waitForTimeout(900)
await d.screenshot({ path: `${OUT}/ui-desktop-project.png` })

await browser.close()
