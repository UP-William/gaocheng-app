// GitHub OAuth device flow (same consent screen as GitHub CLI).
// Writes the token to .tmp/gh-token.json; prints only the one-time code.
import fs from 'node:fs'
import path from 'node:path'

const CLIENT_ID = 'Iv1.b507a08c87ecfe98'
const SCOPE = 'repo'
const dir = path.resolve('.tmp')
fs.mkdirSync(dir, { recursive: true })

async function post(url, form) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(form).toString(),
  })
  return res.json()
}

const start = await post('https://github.com/login/device/code', {
  client_id: CLIENT_ID,
  scope: SCOPE,
})
if (!start.device_code) {
  console.log('DEVICE_FLOW_ERROR', JSON.stringify(start))
  process.exit(1)
}

console.log(`CODE=${start.user_code}`)
console.log(`URL=${start.verification_uri}`)
console.log(`EXPIRES_IN=${start.expires_in}`)

const deadline = Date.now() + start.expires_in * 1000
let interval = (start.interval || 5) * 1000

while (Date.now() < deadline) {
  await new Promise((r) => setTimeout(r, interval))
  const token = await post('https://github.com/login/oauth/access_token', {
    client_id: CLIENT_ID,
    device_code: start.device_code,
    grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
  })
  if (token.access_token) {
    fs.writeFileSync(
      path.join(dir, 'gh-token.json'),
      JSON.stringify({ token: token.access_token, scope: token.scope, at: Date.now() }),
      'utf8'
    )
    console.log('AUTH_OK scope=' + token.scope)
    process.exit(0)
  }
  if (token.error === 'authorization_pending') continue
  if (token.error === 'slow_down') { interval += 5000; continue }
  console.log('AUTH_FAILED', token.error, token.error_description || '')
  process.exit(2)
}
console.log('AUTH_EXPIRED')
process.exit(3)
