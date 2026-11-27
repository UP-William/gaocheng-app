import { chromium } from 'playwright-core'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const URL = 'https://up-william.github.io/gaocheng/'
const browser = await chromium.launch({ executablePath: EDGE, headless: true })
const errors = []

const p = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
await p.goto(URL, { waitUntil: 'networkidle' })
await p.screenshot({ path: 'shots/live-login-light.png' })
console.log('bg:', await p.evaluate(() => getComputedStyle(document.body).backgroundColor))
await p.getByText('先以游客身份逛逛').click()
await p.waitForTimeout(1200)
await p.screenshot({ path: 'shots/live-home-light.png' })
console.log('home:', (await p.locator('body').innerText()).slice(0, 120).replace(/\n/g, ' | '))

const d = await browser.newPage({ viewport: { width: 1440, height: 900 } })
await d.goto(URL, { waitUntil: 'networkidle' })
if (await d.getByText('先以游客身份逛逛').count()) await d.getByText('先以游客身份逛逛').click()
await d.waitForTimeout(1000)
await d.screenshot({ path: 'shots/live-desktop-light.png' })
console.log('errors:', errors.length ? errors.slice(0, 3) : 'none')
await browser.close()
