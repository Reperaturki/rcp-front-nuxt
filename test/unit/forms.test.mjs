import { test, expect } from 'vitest'
import { LoginSchema, ChangePasswordSchema, RequestPasswordResetSchema } from '../../types/schemas/auth'
import { formatDate } from '../../utils/formatDate'
import { truncateText } from '../../utils/truncateText'
import { RequestForLeaveSchema, AddLeaveSchema } from '../../types/schemas/leave'
import { LeaveTypes } from '../../constants/leaveTypes'

const request = {
  employeeId: '4c9f8289-fc91-4a46-9e45-570e5e606112',
  startDate: '2028-02-29', endDate: '2028-02-29', type: LeaveTypes.VACATION,
}
test('J: one day of leave on leap day is valid', () => {
  expect(RequestForLeaveSchema.parse(request)).toMatchObject(request)
  expect(AddLeaveSchema.safeParse(request).success).toBe(true)
})
test('J: reversed dates do not create a request', () => {
  expect(RequestForLeaveSchema.safeParse({ ...request, endDate: '2028-02-28' }).success).toBe(false)
})
test('J: reject a calendar date which would silently roll into March', () => {
  expect(RequestForLeaveSchema.safeParse({ ...request, startDate: '2026-02-30', endDate: '2026-03-04' }).success).toBe(false)
})
test('J: bereavement leave requires a reason on both entry paths', () => {
  const special = { ...request, type: LeaveTypes.BEREAVEMENT }
  for (const schema of [RequestForLeaveSchema, AddLeaveSchema]) {
    expect(schema.safeParse(special).success).toBe(false)
    expect(schema.safeParse({ ...special, reason: 'Wniosek testowy' }).success).toBe(true)
  }
})
test('J: unknown employee ID format or unknown type rejected', () => {
  expect(AddLeaveSchema.safeParse({ ...request, employeeId: '0' }).success).toBe(false)
  expect(RequestForLeaveSchema.safeParse({ ...request, type: 'unknown' }).success).toBe(false)
})

test('J: reset and login validate mail consistently', () => {
  for (const [email, ok] of [['u@example.invalid', true], ['missing-domain', false]]) {
    expect(RequestPasswordResetSchema.safeParse({ email }).success).toBe(ok)
    expect(LoginSchema.safeParse({ email, password: 'a'.repeat(12) }).success).toBe(ok)
  }
})
test('J: login length boundaries', () => {
  for (const length of [7, 8, 40, 41]) {
    const data = { email: 'u@example.invalid', password: 'x'.repeat(length) }
    expect(LoginSchema.safeParse(data).success).toBe([8, 40].includes(length))
  }
})
test('J: password change enforces required character classes', () => {
  const old = 'x'.repeat(12)
  const valid = 'Az1!' + old
  for (const newPassword of [valid, old, valid.slice(1), valid.replace('1', ''), valid.replace('!', '')])
    expect(ChangePasswordSchema.safeParse({ oldPassword: old, reOldPassword: old, newPassword }).success).toBe(newPassword === valid)
})
test('J: display UTC date even near Polish midnight', () => {
  expect(formatDate('2026-12-31T23:59:59Z')).toBe('31.12.2026')
})
test('J: truncate only after limit, retain original prefix', () => {
  expect(truncateText('Tekst', 5)).toBe('Tekst')
  expect(truncateText('Teksty', 5)).toBe('Teks...')
})
