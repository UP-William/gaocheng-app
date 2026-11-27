import { chromium } from 'playwright-core'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const browser = await chromium.launch({
  executablePath: EDGE,
  headless: true,
  proxy: { server: 'http://127.0.0.1:7890' },
})
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })

const resp = await page.goto('https://up-william.github.io/gaocheng/', { waitUntil: 'networkidle', timeout: 45000 })
console.log('HTTP', resp.status(), 'TITLE', await page.title())
await page.waitForTimeout(1200)
const body = await page.locator('body').innerText()
console.log('BODY:', body.slice(0, 160).replace(/\n/g, ' | '))
console.log('ERRORS:', errors.length ? errors.slice(0, 3).join(' || ') : 'none')
await page.screenshot({ path: 'shots/pages-live.png', fullPage: false })
await browser.close()
