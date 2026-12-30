import { test } from 'vitest'
import assert from 'node:assert/strict'
import { page, data, login, visit } from '../helpers/browser.mjs'
test('E2E: unauthenticated dashboard does not render private departments', async () => {
  await visit('/dashboard/departments')
  await page.waitForURL(u => !u.pathname.startsWith('/dashboard'))
  assert.equal(await page.getByText(data.label).count(), 0)
})
test('E2E: invalid password keeps the login page', () => login('admin', false))
test('E2E: admin lands on dashboard and SSR restores access to departments', async () => {
  await login('admin')
  await page.waitForURL(/\/dashboard/)
  await visit('/dashboard/departments')
  await page.getByText(data.label, { exact: true }).first().waitFor()
  await page.getByRole('button', { name: /Dodaj oddział/ }).first().waitFor()
})
test('E2E: leave requester is directed to their page and cannot render admin dashboard', async () => {
  await login('leavesRequester')
  await page.waitForURL(/\/leaves\/request/)
  await visit('/dashboard/departments')
  await page.waitForURL(u => !u.pathname.startsWith('/dashboard'))
  assert.equal(await page.getByText(data.label).count(), 0)
})
test('E2E: Jan 31 next month loads February leave requests without skipping to March', async () => {
  await login('admin')
  await page.clock.setFixedTime(new Date('2027-01-31T12:00:00+01:00'))
  const monthly = r => new URL(r.url()).pathname.includes('/leave/for-month/')
  const [first] = await Promise.all([page.waitForResponse(monthly), visit('/leaves/managment/requests')])
  assert.equal(first.status(), 200)
  assert.match(new URL(first.url()).pathname, /2027\/1$/)
  const january = page.getByText('styczeń 2027', { exact: true })
  await january.waitFor()
  const [result] = await Promise.all([page.waitForResponse(monthly), january.locator('..').getByRole('button').last().click()])
  assert.equal(result.status(), 200)
  assert.match(new URL(result.url()).pathname, /2027\/2$/)
  await page.getByText('luty 2027', { exact: true }).waitFor()
})
test('E2E: department name link opens persisted UUID, matching the id link', async () => {
  await login('admin')
  await visit('/dashboard/departments')
  const name = page.getByRole('link', { name: data.label, exact: true })
  await name.first().waitFor()
  const target = '/dashboard/departments/' + data.department
  assert.equal(await name.first().getAttribute('href'), target)
  await name.first().click()
  await page.waitForURL(u => u.pathname === target)
})
