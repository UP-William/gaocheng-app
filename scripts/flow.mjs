import { chromium } from 'playwright-core'
import fs from 'node:fs'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const OUT = 'shots'
fs.mkdirSync(OUT, { recursive: true })

const browser = await chromium.launch({ executablePath: EDGE, headless: true })
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })
const errors = []
page.on('console', (m) => {
  if (m.type() === 'error') {
    errors.push(m.text().slice(0, 300))
    console.log('[console.error]', m.text().slice(0, 300))
  }
})
page.on('pageerror', (e) => {
  errors.push(e.message)
  console.log('[pageerror]', e.message)
})

await page.goto('http://127.0.0.1:8787', { waitUntil: 'networkidle' })
await page.getByRole('button', { name: '注册', exact: true }).click()
await page.getByPlaceholder('3 个字符以上').fill('设计师小林')
await page.getByPlaceholder('6 位以上').fill('123456')
await page.getByRole('button', { name: /创建账户/ }).click()
await page.waitForTimeout(2500)
await page.screenshot({ path: `${OUT}/03-after-register.png` })
console.log('after register:', (await page.locator('body').innerText()).slice(0, 150).replace(/\n/g, ' | '))

// 打开第一个项目
const card = page.getByText('品牌视觉升级 · 客户').first()
if (await card.count()) {
  await card.click()
  await page.waitForTimeout(1200)
  await page.screenshot({ path: `${OUT}/04-project.png`, fullPage: false })
  console.log('project:', (await page.locator('body').innerText()).slice(0, 300).replace(/\n/g, ' | '))
  // 备忘录
  const ta = page.locator('textarea').first()
  if (await ta.count()) {
    await ta.fill('网页端测试：客户要更克制的红。\n第二版周五前给。')
    await page.waitForTimeout(1200)
    console.log('memo saved text:', await ta.inputValue())
    await page.screenshot({ path: `${OUT}/05-project-memo.png` })
  }
} else {
  console.log('project card not found')
}

// 我的
await page.goto('http://127.0.0.1:8787/#/me', { waitUntil: 'networkidle' })
await page.waitForTimeout(1000)
await page.screenshot({ path: `${OUT}/06-me.png` })
console.log('me:', (await page.locator('body').innerText()).slice(0, 250).replace(/\n/g, ' | '))

console.log('ERRORS:', errors.length ? errors : 'none')
await browser.close()
