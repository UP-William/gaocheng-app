import { chromium } from 'playwright-core'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const browser = await chromium.launch({
  executablePath: EDGE,
  headless: true,
  proxy: { server: 'http://127.0.0.1:7890' },
})
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })
await page.goto('https://up-william.github.io/gaocheng/', { waitUntil: 'networkidle', timeout: 45000 })
await page.getByText('先以游客身份逛逛').click()
await page.waitForTimeout(2500)
const body = await page.locator('body').innerText()
console.log('HOME_HAS_HEADING:', body.includes('在做的事'))
console.log('PROJECTS:', /(\d+) 个项目正在进行/.exec(body)?.[1] ?? 'none')
console.log('BODY:', body.slice(0, 120).replace(/\n/g, ' | '))
await page.screenshot({ path: 'shots/pages-live-home.png' })
await browser.close()
