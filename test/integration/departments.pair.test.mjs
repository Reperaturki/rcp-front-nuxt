import { test, expect } from 'vitest'
import { data } from '../fixtures/session.mjs'
import { ofetch } from 'ofetch'
import Api from '../../api/Api'
async function open(role) {
  let cookie
  // In Node, reproduce browser cookie transport with the actual fetch implementation.
  const realFetch = globalThis.fetch
  globalThis.$fetch = ofetch.create({}, {
    fetch: async (url, opts) => {
      const headers = new Headers(opts.headers)
      if (cookie) headers.set('cookie', cookie)
      const res = await realFetch(url, { ...opts, headers })
      const set = res.headers.get('set-cookie')
      if (set) cookie = set.split(';')[0]
      return res
    },
  })
  const api = new Api({ baseUrl: 'http://127.0.0.1:4000/', requestTimeout: 10000 })
  if (role) {
    const response = await api.auth.login({ email: data[role].email, password: data.password })
    expect(response.user.id).toBe(data[role].id)
  }
  return api
}
test('PAIR: unauthenticated department request returns 401', async () => {
  const api = await open()
  await expect(api.department.getAllDepartments()).rejects.toMatchObject({ status: 401 })
})
test('PAIR: inactive account cannot sign in', async () => {
  await expect(open('inactive')).rejects.toMatchObject({ status: 403 })
})
test('PAIR: regular active account cannot manage departments', async () => {
  const api = await open('user')
  await expect(api.department.getAllDepartments()).rejects.toMatchObject({ status: 403 })
})
test('PAIR: admin session ends on logout', async () => {
  const api = await open('admin')
  expect((await api.department.getAllDepartments()).departments).toBeInstanceOf(Array)
  await api.auth.logout()
  await expect(api.department.getAllDepartments()).rejects.toMatchObject({ status: 401 })
})
test('PAIR: department manager must have appropriate role', async () => {
  const api = await open('admin')
  await expect(api.department.create({ name: 'Lab-invalid', userId: data.user.id })).rejects.toMatchObject({ status: 403 })
})
test('PAIR: create, conflict, read, rename and soft-delete a department', async () => {
  const api = await open('admin')
  const input = { name: 'Lab-' + data.leavesRequester.id.slice(0, 8), userId: data.leavesRequester.id }
  const created = await api.department.create(input)
  expect(created.name).toBe(input.name)
  const departmentId = created.id
  await expect(api.department.create(input)).rejects.toMatchObject({ status: 409 })
  expect((await api.department.getDepartmentDetails({ departmentId })).name).toBe(input.name)
  const changed = await api.department.update({ ...input, departmentId, name: input.name + '-new' })
  expect(changed.name).toBe(input.name + '-new')
  await api.department.delete({ departmentId })
  expect((await api.department.getAllDepartments()).departments.map(d => d.id)).not.toContain(departmentId)
})
import { LeaveTypes } from '../../constants/leaveTypes'
import { RequestForLeaveSchema } from '../../types/schemas/leave'
import { CreateEmployeeSchema } from '../../types/schemas/employee'
import { AssignEmploymentSchema } from '../../types/schemas/employment'
const employee = () => CreateEmployeeSchema.parse({
  departmentId: data.department, firstName: 'Ada', lastName: 'Test', middleName: null,
})
async function hired(api, from) {
  const { id } = await api.employee.create(employee())
  const type = await api.employment.create({ name: 'Etat-' + id.slice(0,8), workingHours: 8, breakTimeMinutes: 15 })
  await api.employment.assignToEmployee(AssignEmploymentSchema.parse({ employeeId: id, employmentTypeId: type.id, startDate: from, endDate: null }))
  return id
}
test('PAIR: employee registration, detail, update, department filter and deletion', async () => {
  const api = await open('admin')
  const input = employee()
  const { id } = await api.employee.create(input)
  expect((await api.employee.getOne({ id })).firstName).toBe('Ada')
  const updated = await api.employee.update({ ...input, employeeId: id, lastName: 'Testowa' })
  expect(updated.lastName).toBe('Testowa')
  const { employees } = await api.employee.getByDepartment({ departmentId: data.department })
  expect(employees.some(e => e.id === id)).toBe(true)
  await api.employee.delete({ id })
  await expect(api.employee.getOne({ id })).rejects.toMatchObject({ status: 404 })
})
test('PAIR: issue card, reject duplicate, read assigned employee and revoke', async () => {
  const api = await open('admin')
  const { id } = await api.employee.create(employee())
  const input = { employeeId: id, cardKey: id.slice(0,8) }
  const card = await api.card.assignCardToEmployee(input)
  await expect(api.card.assignCardToEmployee(input)).rejects.toMatchObject({ status: 409 })
  const cardId = card.id
  expect((await api.card.getCardById({ cardId })).employee.id).toBe(id)
  await api.card.deleteCard({ cardId })
  await expect(api.card.getCardById({ cardId })).rejects.toMatchObject({ status: 404 })
})
test('PAIR: leave request after hire, overlap conflict and approval', async () => {
  const api = await open('admin')
  const employeeId = await hired(api, '2026-01-01')
  const body = RequestForLeaveSchema.parse({ employeeId, startDate: '2026-02-11', endDate: '2026-02-12', type: LeaveTypes.VACATION })
  const leave = await api.leave.request(body)
  expect(leave.isApproved).toBe(false)
  await expect(api.leave.request(body)).rejects.toMatchObject({ status: 409 })
  const result = await api.leave.approve({ leaveId: leave.id })
  expect(result.isApproved).toBe(true)
  expect((await api.leave.getById({ leaveId: leave.id })).isApproved).toBe(true)
})
test('PAIR: leave before the first employment period must be refused', async () => {
  const api = await open('admin')
  const employeeId = await hired(api, '2026-05-01')
  const body = RequestForLeaveSchema.parse({ employeeId, startDate: '2026-02-10', endDate: '2026-02-12', type: LeaveTypes.VACATION })
  await expect(api.leave.request(body)).rejects.toMatchObject({ status: 403 })
})
test('PAIR: holiday listing reflects creation and retirement', async () => {
  const api = await open('admin')
  const holiday = await api.holiday.add({ name: 'Lab-' + data.department.slice(0,8), date: '2026-04-14', isFixed: false })
  const ids = async () => (await api.holiday.getForYear({ year: 2026 })).map(x => x.id)
  expect(await ids()).toContain(holiday.id)
  await api.holiday.delete({ id: holiday.id })
  expect(await ids()).not.toContain(holiday.id)
})
import { GetAdjustmentsByMonthSchema } from '../../types/schemas/workdayAdjustment'
import { attendanceTimestamp } from '../../utils/attendanceTimestamp'
test('PAIR: monthly workday adjustment contract returns the added date', async () => {
  const api = await open('admin')
  const input = { date: '2026-07-14', time: '09:00', type: 'LATE_START', reason: data.label }
  const record = await api.workdayAdjustment.create(input)
  try {
    expect((await api.workdayAdjustment.getById({ adjustmentId: record.id })).time).toBe('09:00')
    const month = GetAdjustmentsByMonthSchema.parse({ year: 2026, month: 7 })
    const list = await api.workdayAdjustment.getByMonth(month)
    expect(list.some(x => x.id === record.id)).toBe(true)
  } finally { await api.workdayAdjustment.delete({ id: record.id }) }
})
test('PAIR: reader lifecycle, manual attendance, preview, confirmation, timesheet and cancellation', async () => {
  const api = await open('admin')
  const employeeId = await hired(api, '2026-01-01')
  const cardKey = 'c' + employeeId.slice(0, 8)
  await api.card.assignCardToEmployee({ employeeId, cardKey })
  const reader = await api.cardReader.create({ name: cardKey, type: 'ENTRY' })
  const readerId = reader.id
  await api.cardReader.create({ name: cardKey + 'out', type: 'EXIT' })
  expect((await api.cardReader.getById({ readerId })).type).toBe('ENTRY')
  const day = '2026-07-07'
  const dateTimeRead = attendanceTimestamp(day, '08:30')
  const counts = await api.attendance.getEmptyDays(day, day, new AbortController().signal)
  expect(counts[employeeId]).toBe(1)
  const hit = await api.attendance.registerEmployeeAttendance({ readerId, cardKey, dateTimeRead })
  expect(Date.parse(hit.timestamp)).toBe(dateTimeRead)
  const input = { employeeIds: [employeeId], from: day, to: day, skipEmptyDays: true, extendExit: false }
  const preview = await api.attendance.bulkFill(input)
  expect(preview.added).toBe(1)
  const confirm = { ...input, previewId: preview.previewId }
  await api.attendance.bulkFill(confirm)
  await expect(api.attendance.bulkFill(confirm)).rejects.toMatchObject({ status: 409 })
  const month = { year: '2026', month: '07', employeeId }
  const shifts = await api.attendance.getMonthlyAttendanceForEmployee(month)
  expect(shifts.count).toBe(2)
  const hours = await api.attendance.calculateEmployeeWorkHoursForDate({ employeeId, date: day })
  expect(hours).toMatchObject({ entry: '08:30', exit: '16:30', hoursWorked: 8 })
  const report = await api.attendance.generateMonthlyReportForEmployee(month)
  expect(report.totalWorkedHours).toBe(8)
  const norm = await api.attendance.calculateEmployeeMonthlyNorm(month)
  expect(report.requiredMonthlyHours).toBe(norm.requiredMonthlyHours)
  await api.attendance.deleteEmployeeAttendance({ attendanceId: hit.id })
  expect((await api.attendance.getMonthlyAttendanceForEmployee(month)).count).toBe(1)
  await api.cardReader.delete({ readerId })
  await expect(api.cardReader.getById({ readerId })).rejects.toMatchObject({ status: 404 })
})
test('PAIR: preferred hours and manual shift respect DST across the last March weekend', async () => {
  const api = await open('admin')
  const employeeId = await hired(api, '2026-01-01')
  const cardKey = 'd' + employeeId.slice(0, 8)
  // This scenario must also work by itself, against an empty database.
  await api.cardReader.create({ name: cardKey + 'in', type: 'ENTRY' })
  await api.cardReader.create({ name: cardKey + 'out', type: 'EXIT' })
  await api.card.assignCardToEmployee({ employeeId, cardKey })
  await api.employment.setPreferredWorkingHoursForEmployee({ employeeId, startTime: '07:30', startDate: '2026-01-01', endDate: null })
  expect((await api.employment.getEmployeePreferredWorkingHours({ employeeId })).startTime).toBe('07:30')
  const input = { employeeIds: [employeeId], from: '2026-03-27', to: '2026-03-30', skipEmptyDays: false, extendExit: false }
  const preview = await api.attendance.bulkFill(input)
  expect(preview).toMatchObject({ added: 4, daysOff: 2 })
  await api.attendance.bulkFill({ ...input, previewId: preview.previewId })
  const month = await api.attendance.getMonthlyAttendanceForEmployee({ employeeId, year: '2026', month: '03' })
  expect(month.attendances.map(r => new Date(r.timestamp).toISOString().slice(5,16)).sort()).toEqual([
    '03-27T06:30', '03-27T14:30', '03-30T05:30', '03-30T13:30',
  ])
})
import { UpdateDepartmentSchema } from '../../types/schemas/department'
test('PAIR: clearing department owner using values accepted by the Nuxt form persists in API', async () => {
  const api = await open('admin')
  const name = data.label + '-clear'
  const dep = await api.department.create({ name, userId: data.freeRequester.id })
  try {
    const input = UpdateDepartmentSchema.parse({ name, departmentId: dep.id, userId: undefined })
    await api.department.update(input)
    const result = await api.department.getDepartmentDetails({ departmentId: dep.id })
    expect(result.user).toBeNull()
  } finally { await api.department.delete({ departmentId: dep.id }) }
})
test('PAIR: admin user update via Nuxt client uses a supported profile endpoint', async () => {
  const api = await open('admin')
  const username = 'edited' + data.department.slice(0,8)
  const result = await api.user.updateMe({ username })
  expect(result.username).toBe(username)
})
test('PAIR: manager account options match current department ownership and role list', async () => {
  const api = await open('admin')
  const roles = await api.roles.getAll()
  expect(roles.roles.map(x => x.name)).toContain('leavesRequester')
  const result = await api.user.getUserByRole({ role: 'leavesRequester' })
  expect(result.users.map(x => x.id)).toContain(data.leavesRequester.id)
})
test('PAIR: user directory, card and employee detail share the same department and identity', async () => {
  const api = await open('admin')
  const employeeId = await hired(api, '2026-01-01')
  const card = await api.card.assignCardToEmployee({ employeeId, cardKey: 'card' + employeeId.slice(0,8) })
  const info = await api.employee.getOne({ id: employeeId })
  expect(info.department.id).toBe(data.department)
  expect(info.cards.map(x => x.id)).toContain(card.id)
  const cards = await api.card.getEmployeeCards({ employeeId })
  expect(cards.cards.map(x => x.id)).toEqual([card.id])
  const people = await api.employee.getByDepartment({ departmentId: data.department })
  expect(people.employees.map(x => x.id)).toContain(employeeId)
})
