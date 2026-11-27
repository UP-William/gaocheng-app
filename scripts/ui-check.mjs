import { chromium } from 'playwright-core'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const BASE = 'http://127.0.0.1:8787'
const checks = []
const check = (name, ok, detail = '') => {
  checks.push({ name, ok })
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`)
}

const browser = await chromium.launch({ executablePath: EDGE, headless: true })
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })
page.on('pageerror', (e) => console.log('[pageerror]', e.message))

await page.goto(BASE, { waitUntil: 'networkidle' })
await page.getByText('先以游客身份逛逛').click()
await page.waitForTimeout(1500)

await page.goto(`${BASE}/#/me`, { waitUntil: 'networkidle' })
await page.waitForTimeout(600)
await page.getByRole('button', { name: /立即同步/ }).click()
await page.waitForTimeout(2500)
const me = await page.locator('body').innerText()
check('同步拉取服务端数据', /同步完成/.test(me), me.split('\n').find((l) => l.includes('同步完成')) || '')

await page.goto(`${BASE}/#/files`, { waitUntil: 'networkidle' })
await page.waitForTimeout(800)
const files = await page.locator('body').innerText()
check('文件库出现网页上传的文件', files.includes('交付预览.png'))
check('文件库有关联项目名', files.includes('品牌视觉升级'))
await page.screenshot({ path: 'shots/web-files.png' })

await page.goto(`${BASE}/#/calendar`, { waitUntil: 'networkidle' })
await page.waitForTimeout(800)
const cal = await page.locator('body').innerText()
check('日历显示本月截止统计', /个截止日/.test(cal), cal.split('\n')[0])
await page.screenshot({ path: 'shots/web-calendar.png' })

const failed = checks.filter((c) => !c.ok)
console.log(failed.length ? `RESULT FAIL ${failed.length}/${checks.length}` : `RESULT PASS ${checks.length}/${checks.length}`)
await browser.close()
process.exit(failed.length ? 1 : 0)
