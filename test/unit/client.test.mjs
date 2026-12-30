import { test, expect, vi, beforeEach, afterEach } from 'vitest'
import { ofetch, FetchError } from 'ofetch'
import Api from '../../api/Api'
import { useApi } from '../../composables/useApi'
import { useErrorHandler } from '../../composables/useErrorHandler'
import { useFetchErrorHandler } from '../../composables/useFetchErrorHandler'
import { useSelfClosingToast } from '../../composables/useSelfClosingToast'
const popup = vi.hoisted(() => Object.assign(vi.fn(), { dismiss: vi.fn() }))
vi.mock('vue-toastification', () => ({ useToast: () => popup }))

// Real ofetch URL joining and JSON serialization, in-memory transport, no backend.
let api, calls, transport
const raw = 'http://127.0.0.1:4000/'
const month = { year: '2026', month: '02', employeeId: 'e' }
const day = { employeeId: 'e', date: '2026-02-10' }
const person = { firstName: 'Ada', lastName: 'Żak', middleName: null, departmentId: 'd' }
beforeEach(() => {
    calls = []
    transport = vi.fn(async (path, opts) => {
        const url = new URL(path)
        calls.push({
            path: opts.method + ' ' + url.pathname.replace(/\/$/, ''),
            body: opts.body ? JSON.parse(opts.body) : undefined,
            query: Object.fromEntries(url.searchParams), credentials: opts.credentials, signal: opts.signal,
        })
        return Response.json({ ok: true }, { status: 200 })
    })
    vi.stubGlobal('$fetch', ofetch.create({}, { fetch: transport }))
    api = new Api({ baseUrl: raw, requestTimeout: 10000 })
})
afterEach(() => { vi.unstubAllGlobals(); vi.clearAllMocks() })
const paths = (...expected) => {
    expect(calls.map(x => x.path)).toEqual(expected)
    expect(calls.every(x => x.credentials === 'include')).toBe(true)
}
test('J: Nuxt injection and SSR profile preserve request fetch, cookie context and timeout', () => {
    const handler = {}
    vi.stubGlobal('useNuxtApp', () => ({ $api: api, $errorHandler: handler }))
    expect(useApi()).toBe(api)
    expect(useErrorHandler()).toBe(handler)
    const request = vi.fn()
    vi.stubGlobal('useRequestFetch', () => request)
    const useFetch = vi.fn()
    vi.stubGlobal('useFetch', useFetch)
    api.user.me()
    expect(useFetch).toHaveBeenCalledWith('me', expect.objectContaining({ baseURL: raw + 'user/', credentials: 'include', server: true, timeout: 10000, $fetch: request }))
    expect(transport).not.toHaveBeenCalled()
})
test('J: reset and invitation credentials stay in bodies and never enter URLs', async () => {
    const email = 'lab@example.invalid'
    const token = 'sample-not-real'
    const pass = 'Synthetic!1'
    await api.auth.login({ email, password: pass })
    await api.auth.changePassword({ oldPassword: pass, reOldPassword: pass, newPassword: pass + 'x' })
    await api.auth.requestPasswordReset({ email })
    await api.auth.resetPassword({ token, newPassword: pass, reNewPassword: pass })
    await api.auth.acceptIntive({ username: 'test', token, password: pass, rePassword: pass })
    await api.auth.logout()
    paths('POST /auth/login','POST /auth/change-password','POST /auth/request-password-reset','POST /auth/reset-password','POST /auth/invite/accept','POST /auth/logout')
    expect(calls.every(x => !Object.keys(x.query).length)).toBe(true)
    expect(calls[3].body.token).toBe(token)
    expect(calls[4].body.username).toBe('test')
})
test('J: invitation id in detail path, withdrawal body and role query match routers', async () => {
    const id = 'i'
    await api.roles.getAll()
    await api.user.getUserByRole({ role: 'leavesRequester' })
    await api.auth.createInvite({ email: 'lab@example.invalid', roleId: 'r' })
    await api.auth.listInvites()
    await api.auth.getInviteById({ id })
    await api.auth.resendInvite({ id })
    await api.auth.removeInvite({ id })
    paths('GET /role','GET /user','POST /auth/invite','GET /auth/invite/list','GET /auth/invite/i','POST /auth/invite/resend','DELETE /auth/invite/remove')
    expect(calls[1].query.role).toBe('leavesRequester')
    expect(calls.at(-1).body).toEqual({ id })
})
test('J: scope employee reads and serialize pagination, leave identities out of edit body', async () => {
    await api.employee.create(person)
    await api.employee.getAll({ limit: 150, offset: 300, orderBy: 'lastName', sort: 'desc' })
    await api.employee.getOne({ id: 'e' })
    await api.employee.getByDepartment({ departmentId: 'd' })
    await api.employee.update({ ...person, employeeId: 'e' })
    await api.employee.delete({ id: 'e' })
    paths('POST /employee','GET /employee','GET /employee/e','GET /employee/by-department/d','PATCH /employee/e','DELETE /employee/e')
    expect(calls[1].query).toMatchObject({ limit: '150', offset: '300' })
    expect(calls[4].body).toEqual(person)
})
test('J: department ownership can be explicitly cleared in transport', async () => {
    const departmentId = 'd'
    await api.department.create({ name: 'Kadry', userId: 'a' })
    await api.department.getAllDepartments()
    await api.department.getDepartmentDetails({ departmentId })
    await api.department.update({ departmentId, name: 'Kadry', userId: null })
    await api.department.delete({ departmentId })
    paths('POST /department','GET /department','GET /department/d','PATCH /department/d','DELETE /department/d')
    expect(calls[3].body).toEqual({ name: 'Kadry', userId: null })
})
test('J: assignment references employee before type and sends schedule dates unchanged', async () => {
    const id = { employeeId: 'e', employmentTypeId: 't' }
    const dates = { startDate: '2026-02-02', endDate: null }
    await api.employment.create({ name: 'Etat', workingHours: 8, breakTimeMinutes: 15 })
    await api.employment.getAllType()
    await api.employment.getTypeById(id)
    await api.employment.assignToEmployee({ ...id, ...dates })
    await api.employment.getForEmployee(id)
    await api.employment.setPreferredWorkingHoursForEmployee({ employeeId: 'e', startTime: '07:30', ...dates })
    await api.employment.getEmployeePreferredWorkingHours(id)
    await api.employment.unassignFromEmployee(id)
    await api.employment.delete({ employmentId: 't' })
    paths('POST /employment/employment-type','GET /employment/employment-types','GET /employment/employment-types/t','POST /employment/assign-employment',
        'GET /employment/employee-employment/e','POST /employment/preferred-working-hours','GET /employment/preferred-working-hours/e',
        'DELETE /employment/unassign-employment/e/t','DELETE /employment/employment-type/t')
    expect(calls[3].body).toMatchObject(dates)
    expect(calls[5].body.startTime).toBe('07:30')
})
test('J: distinguish card, employee and reader identifiers; preserve leading zeroes', async () => {
    const card = { employeeId: 'e', cardKey: '007' }
    await api.card.assignCardToEmployee(card)
    await api.card.getAllCards({ limit: 50, offset: 100 })
    await api.card.getEmployeeCards({ employeeId: 'e' })
    await api.card.getCardById({ cardId: 'c' })
    await api.card.deleteCard({ cardId: 'c' })
    const reader = { name: 'In', type: 'ENTRY' }
    await api.cardReader.create(reader)
    await api.cardReader.list({ limit: 50, offset: 0 })
    await api.cardReader.getById({ readerId: 'r' })
    await api.cardReader.update({ ...reader, readerId: 'r', type: 'EXIT' })
    await api.cardReader.delete({ readerId: 'r' })
    paths('POST /card/assign','GET /card','GET /card/employee/e','GET /card/c','DELETE /card/c',
        'POST /card-reader/create','GET /card-reader/list','GET /card-reader/r','PATCH /card-reader/r','DELETE /card-reader/r')
    expect(calls[0].body).toEqual(card)
    expect(calls[1].query.offset).toBe('100')
    expect(calls[8].body.type).toBe('EXIT')
})
test('J: attendance keeps epoch milliseconds, pagination, range and preview id', async () => {
    const dateTimeRead = Date.parse('2026-02-11T09:00:00Z')
    const range = { from: '2026-02-10', to: '2026-02-12' }
    await api.attendance.registerEmployeeAttendance({ cardKey: '07', readerId: 'r', dateTimeRead })
    await api.attendance.getEmptyDays(range.from, range.to, new AbortController().signal)
    await api.attendance.bulkFill({ ...range, employeeIds: ['e'], previewId: 'p'.repeat(64), extendExit: true })
    await api.attendance.getMonthlyAttendanceForEmployee({ ...month, limit: 100, offset: 0 })
    await api.attendance.getAttendanceForDate(day)
    await api.attendance.getUnregisteredCardReads()
    await api.attendance.deleteEmployeeAttendance({ attendanceId: 'a' })
    paths('POST /attendance/read','GET /attendance/empty-days','POST /attendance/bulk-fill','GET /attendance/monthly/e/2026/02','GET /attendance/daily','GET /attendance/unregistered','DELETE /attendance/a')
    expect(calls[0].body.dateTimeRead).toBe(dateTimeRead)
    expect(calls[1].query).toEqual(range)
    expect(calls[2].body.previewId).toHaveLength(64)
    expect(calls[3].query.offset).toBe('0')
    expect(calls[4].query.date).toBe(day.date)
})
test('J: norm, worked hours, report, downloads and statistics use distinct GET endpoints', async () => {
    const a = api.attendance
    await a.calculateEmployeeDailyNormForDate(day)
    await a.calculateEmployeeWorkHoursForDate(day)
    await a.calculateEmployeeMonthlyNorm(month)
    await a.generateMonthlyReportForEmployee(month)
    await a.downloadMonthlyCsvReportForEmployee(month)
    await a.downloadMonthlyPdfReportForEmployee(month)
    await api.statistics.getSummary()
    await api.statistics.getAttendanceChartData()
    paths('GET /attendance/daily-norm/e/2026-02-10','GET /attendance/work-hours/e/2026-02-10','GET /attendance/monthly-norm/e/2026/02',
        'GET /attendance/monthly-report/e/2026/02','GET /attendance/monthly-report/csv/e/2026/02','GET /attendance/monthly-report/pdf/e/2026/02',
        'GET /statistics/summary','GET /statistics/attendance-chart-data')
})
test('J: approval, manager addition and withdrawal use distinct paths and HTTP verbs', async () => {
    const body = { employeeId: 'e', startDate: '2026-02-10', endDate: '2026-02-12' }
    const id = { leaveId: 'l' }
    await api.leave.request(body)
    await api.leave.add(body)
    await api.leave.getAll()
    await api.leave.getAllForMonth({ year: 2026, month: 2 })
    await api.leave.getById(id)
    await api.leave.approve(id)
    await api.leave.updateAdmin({ ...id, ...body, newStatus: 'APPROVED' })
    await api.leave.disapprove(id)
    paths('POST /leave/request','POST /leave','GET /leave','GET /leave/for-month/2026/2','GET /leave/l','PATCH /leave/l','PATCH /leave/admin/l','DELETE /leave/l')
    expect(calls[6].body.newStatus).toBe('APPROVED')
})
test('J: holiday year, adjustment month and pagination use separate parameters', async () => {
    const input = { date: day.date, name: 'Lab', isFixed: false }
    await api.holiday.add(input)
    await api.holiday.getForYear({ year: 2026 })
    await api.holiday.delete({ id: 'h' })
    await api.workdayAdjustment.create({ date: day.date, type: 'EARLY_END', time: '13:00' })
    await api.workdayAdjustment.getAll({ limit: 100, offset: 200 })
    await api.workdayAdjustment.getByMonth({ year: 2026, month: 2 })
    await api.workdayAdjustment.getById({ adjustmentId: 'a' })
    await api.workdayAdjustment.delete({ id: 'a' })
    paths('POST /holiday/add','GET /holiday/2026','DELETE /holiday/h','POST /workday-adjustment','GET /workday-adjustment','GET /workday-adjustment/2026/2','GET /workday-adjustment/a','DELETE /workday-adjustment/a')
    expect(calls[0].body).toEqual(input)
    expect(calls[4].query.offset).toBe('200')
})
test('J: feedback classifies validation, HTTP, and connection failures, dismisses stale toast', () => {
    const add = vi.fn()
    vi.stubGlobal('useToast', () => ({ add }))
    const err = new FetchError('incorrect')
    Object.defineProperty(err, 'statusCode', { value: 422 })
    const handle = useFetchErrorHandler('Dział', err)
    handle(new FetchError('busy'))
    handle(Error('offline'))
    expect(add.mock.calls.map(([x]) => x.description)).toEqual(['Podane dane są błędne','busy','Coś poszło nie tak'])
    const feedback = useSelfClosingToast()
    popup.mockReturnValueOnce(4).mockReturnValueOnce(5)
    feedback.toast('a')
    feedback.toast('b')
    feedback.dismiss()
    expect(popup.dismiss.mock.calls).toEqual([[4], [5]])
})
