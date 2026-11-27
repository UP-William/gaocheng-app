import { chromium } from 'playwright-core'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const URL = 'http://127.0.0.1:8787'
const browser = await chromium.launch({ executablePath: EDGE, headless: true })
const errors = []

const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))

await page.goto(URL, { waitUntil: 'networkidle' })
await page.getByText('先以游客身份逛逛').click()
await page.waitForTimeout(1000)
await page.getByRole('link', { name: '我的' }).last().click()
await page.waitForTimeout(700)

const card = page.locator('section', { hasText: '配色与纹理' }).first()
await card.scrollIntoViewIfNeeded()
await page.waitForTimeout(300)
await page.screenshot({ path: 'shots/look-default.png' })

// 睡莲 + 滑丝
await page.getByRole('button', { name: /睡莲/ }).click()
await page.getByRole('button', { name: '滑丝' }).click()
await page.waitForTimeout(500)
const slider = page.getByLabel('纹理强度')
await slider.fill('70')
await page.waitForTimeout(400)
await page.screenshot({ path: 'shots/look-lily-silk.png' })

// 草甸 + 点缀
await page.getByRole('button', { name: /草甸/ }).click()
await page.getByRole('button', { name: '点缀' }).click()
await slider.fill('85')
await page.waitForTimeout(400)
await page.screenshot({ path: 'shots/look-meadow-dots.png' })

// 自定义四色：把主色改深
const inputs = page.locator('input[type="color"]')
await inputs.nth(0).evaluate((el) => {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
  setter?.call(el, '#2F5D50')
  el.dispatchEvent(new Event('input', { bubbles: true }))
  el.dispatchEvent(new Event('change', { bubbles: true }))
})
await page.waitForTimeout(500)
await page.screenshot({ path: 'shots/look-custom.png' })

// 回首页看整体
await page.getByRole('link', { name: '项目' }).last().click()
await page.waitForTimeout(800)
await page.screenshot({ path: 'shots/look-home-meadow.png' })

const css = await page.evaluate(() => {
  const s = getComputedStyle(document.documentElement)
  return {
    brand: s.getPropertyValue('--brand-rgb').trim(),
    tex: document.documentElement.dataset.tex,
    level: s.getPropertyValue('--tex-level').trim(),
    mesh1: s.getPropertyValue('--mesh-1').trim(),
  }
})
console.log('vars:', css)
console.log('errors:', errors.length ? errors.slice(0, 3) : 'none')

const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 } })
await desktop.goto(URL, { waitUntil: 'networkidle' })
if (await desktop.getByText('先以游客身份逛逛').count()) {
  await desktop.getByText('先以游客身份逛逛').click()
  await desktop.waitForTimeout(800)
}
await desktop.evaluate(() => localStorage.setItem('gc_look_v1', JSON.stringify({ paletteId: 'lily', custom: ['#5E7F9E', '#8FB3A7', '#C9BBD8', '#F0D9C4'], texture: 'silk', level: 0.5 })))
await desktop.reload({ waitUntil: 'networkidle' })
await desktop.waitForTimeout(900)
await desktop.screenshot({ path: 'shots/look-desktop-lily.png' })
await browser.close()
