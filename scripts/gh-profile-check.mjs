import { chromium } from 'playwright-core'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const PROFILE = 'C:\\Users\\Lenovo\\Desktop\\AI桌面\\portfolio-site\\_work\\edgeprof-pages'

const ctx = await chromium.launchPersistentContext(PROFILE, {
  executablePath: EDGE,
  headless: true,
  proxy: { server: 'http://127.0.0.1:7890' },
  viewport: { width: 1280, height: 900 },
})
const page = await ctx.newPage()
await page.goto('https://github.com/UP-William', { waitUntil: 'domcontentloaded', timeout: 45000 })
await page.waitForTimeout(2500)
const text = await page.locator('body').innerText()
const loggedIn = !/Sign in\s*\/\s*Sign up/i.test(text) && !/Sign in to GitHub/i.test(text)
console.log('URL:', page.url())
console.log('LOGGED_IN:', loggedIn)
console.log('HEAD:', text.slice(0, 300).replace(/\n/g, ' | '))
await page.screenshot({ path: 'shots/gh-profile.png' })
await ctx.close()
