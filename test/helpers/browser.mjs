import { chromium } from 'playwright-core'
import { beforeAll, afterAll, beforeEach, afterEach } from 'vitest'
import { data } from '../fixtures/session.mjs'
import assert from 'node:assert/strict'
export { data }
let browser, context
export let page
const baseURL = 'http://127.0.0.1:5000'
beforeAll(async () => {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium-headless-shell', headless: true })
  console.log('Chromium ' + browser.version())
})
beforeEach(async () => {
  context = await browser.newContext({ baseURL, locale: 'pl-PL', timezoneId: 'Europe/Warsaw' })
  page = await context.newPage()
  page.setDefaultTimeout(15000)
  page.on('pageerror', err => console.log('pageerror', err.name))
  page.on('response', r => {
    if (r.status() >= 400) console.log('http', r.status(), new URL(r.url()).pathname.split('/').slice(0,3).join('/'))
  })
})
afterEach(async () => { await context?.close() })
afterAll(async () => { await browser?.close() })
export async function login(role, valid = true) {
  await page.goto('/login', { waitUntil: 'domcontentloaded' })
  const field = page.locator('input[type=email]').first()
  await field.fill(data[role].email)
  await page.locator('input[type=password]').first().fill(valid ? data.password : 'BadSample1!')
  const submit = page.locator('button[type=submit]').first()
  const [response] = await Promise.all([
    page.waitForResponse(r => new URL(r.url()).pathname.endsWith('/auth/login') && r.request().method() === 'POST'),
    submit.click(),
  ])
  assert.equal(response.status(), valid ? 200 : 401)
  if (valid) await page.waitForURL(u => u.pathname !== '/login')
  else assert.equal(new URL(page.url()).pathname, '/login')
}
export async function visit(path) {
  await page.goto(path, { waitUntil: 'domcontentloaded' })
}
