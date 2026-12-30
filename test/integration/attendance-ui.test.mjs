// @vitest-environment jsdom
import { test, expect, vi, beforeEach } from 'vitest'
import { api, router, route, toast, report, download, links, revoke, setup, settle, cell } from '../fixtures/view.mjs'
import Bulk from '../../components/dashboard/employees/BulkAttendanceForm.vue'
import Register from '../../components/dashboard/employees/AddAttendanceForm.vue'
import Assign from '../../components/dashboard/employment/AssignEmploymentForm.vue'
import Monthly from '../../pages/dashboard/attendance/monthly-report.vue'
import Requests from '../../pages/leaves/managment/requests/index.vue'

const staff = [
    { id: 'b', lastName: 'Żak', firstName: 'Iga', department: { name: 'Kadry' } },
    { id: 'a', lastName: 'Nowak', firstName: 'Jan' },
]
const preview = { previewId: 'p'.repeat(64), added: 2, moved: 0, rows: [{ skipped: true }, { skipped: false }] }
const shift = { date: '10.02.2026', requiredHours: 8, requiredMinutes: 0, workedHours: 7, workedMinutes: 55 }
const requests = staff.map(employee => ({ id: employee.id, employee, isApproved: false, rejectedAt: null }))
beforeEach(() => {
    route.query = { employeeId: 'a', name: 'Jan', year: '2026', month: '2', cardKey: 'card', employeeFirstName: 'Jan', employeeLastName: 'Nowak' }
    api.employee = { getAll: vi.fn(async ({ offset }) => ({ count: 2, employees: staff.slice(offset, offset + 1) })) }
    api.attendance = {
        getEmptyDays: vi.fn(async () => ({ a: 2 })), bulkFill: vi.fn(async () => preview),
        registerEmployeeAttendance: vi.fn(), generateMonthlyReportForEmployee: vi.fn(async () => ({ reportData: [shift] })),
    }
    api.cardReader = { list: vi.fn(async () => ({ readers: [{ id: 'out', type: 'EXIT' }, { id: 'in', type: 'ENTRY' }] })) }
    api.employment = { assignToEmployee: vi.fn(), getAllType: vi.fn(async () => ({ employmentTypes: [{ id: 'f', name: 'etat' }] })) }
    api.leave = { getAllForMonth: vi.fn(async () => ({ leaves: requests })), approve: vi.fn(), disapprove: vi.fn() }
})
async function bulk(month = new Date(2026, 1, 15)) {
    const s = await setup(Bulk, { month })
    await s.start()
    await settle()
    return s
}
test('I-UI: fetch all employee pages, sort in Polish, deduplicate filtered selection', async () => {
    const s = await bulk()
    expect(api.employee.getAll.mock.calls.map(([x]) => x.offset)).toEqual([0, 1])
    expect(s.employees.map(x => x.value)).toEqual(['a', 'b'])
    expect(s.rangeLabel).toBe('01.02.2026 – 28.02.2026')
    expect(s.emptyDays).toEqual({ a: 2 })
    expect(s.invalid).toBe(true)
    s.search = ' kadRY '
    s.selectFiltered()
    s.selectFiltered()
    expect(s.selected).toEqual(['b'])
    expect(s.invalid).toBe(false)
})
test('I-UI: preview then confirm sends minutes and preview id once, disables double submit', async () => {
    const s = await bulk()
    s.selected = ['a']
    s.custom = true
    s.hours = 7.25
    s.extendExit = true
    await Promise.all([s.submit(), s.submit()])
    expect(api.attendance.bulkFill).toHaveBeenCalledOnce()
    expect(api.attendance.bulkFill.mock.calls[0][0]).toEqual({
        employeeIds: ['a'], from: '2026-02-01', to: '2026-02-28', minutes: 435, extendExit: true,
        skipEmptyDays: true, previewId: undefined,
    })
    expect(s.rows).toHaveLength(1)
    s.showSkipped = true
    expect(s.rows).toHaveLength(2)
    await s.submit()
    expect(api.attendance.bulkFill.mock.calls[1][0].previewId).toBe(preview.previewId)
    expect(s.open).toBe(false)
    expect(toast.add).toHaveBeenCalledWith(expect.objectContaining({ color: 'success' }))
})
test('I-UI: stale preview resets on 409 and keeps form open', async () => {
    const s = await bulk()
    s.selectFiltered()
    await s.submit()
    api.attendance.bulkFill.mockRejectedValueOnce({ status: 409 })
    await s.submit()
    expect(s.preview).toBeUndefined()
    expect(s.open).toBe(true)
    expect(s.busy).toBe(false)
    expect(report).toHaveBeenCalled()
})
test('I-UI: changing the date cancels older empty-day counts and guards oversized intervals', async () => {
    const pending = Promise.withResolvers()
    api.attendance.getEmptyDays.mockReturnValueOnce(pending.promise)
    const s = await bulk()
    const signal = api.attendance.getEmptyDays.mock.calls[0][2]
    s.dates = { start: '2025-01-01', end: '2026-02-01' }
    await settle()
    expect(signal.aborted).toBe(true)
    pending.resolve({ a: 99 })
    await settle()
    expect(s.emptyDays).toEqual({})
    expect(s.rangeTooLong).toBe(true)
    s.selectFiltered()
    await s.submit()
    expect(api.attendance.bulkFill).not.toHaveBeenCalled()
})
test('I-UI: custom length and empty-day fetch errors do not lock the dialog', async () => {
    api.attendance.getEmptyDays.mockRejectedValueOnce(Error('timeout'))
    const s = await bulk()
    expect(s.checkFailed).toBe(true)
    expect(s.checkingDays).toBe(false)
    s.selectFiltered()
    s.custom = true
    for (const n of [24, -1, 0]) { s.hours = n; expect(s.invalid).toBe(true) }
    s.hours = 23.9
    expect(s.invalid).toBe(false)
})
test('I-UI: future month cannot submit a reversed range ending today', async () => {
    const s = await bulk(new Date(2030, 0, 15))
    s.selectFiltered()
    expect(s.invalid).toBe(true)
})
test('I-UI: a reversed range skips both empty-day counts and bulk preview', async () => {
    const s = await bulk()
    s.selectFiltered()
    api.attendance.getEmptyDays.mockClear()
    s.dates = { start: '2026-02-14', end: '2026-02-13' }
    await settle()
    await s.submit()
    expect(s.invalid).toBe(true)
    expect(api.attendance.getEmptyDays).not.toHaveBeenCalled()
    expect(api.attendance.bulkFill).not.toHaveBeenCalled()
})
test('I-UI: changing options while a preview is loading requires a fresh preview', async () => {
    const s = await bulk()
    s.selectFiltered()
    const pending = Promise.withResolvers()
    api.attendance.bulkFill.mockReturnValueOnce(pending.promise)
    const loading = s.submit()
    s.extendExit = true
    pending.resolve(preview)
    await loading
    expect(s.preview).toBeUndefined()
    await s.submit()
    expect(api.attendance.bulkFill).toHaveBeenLastCalledWith(expect.objectContaining({
        extendExit: true, previewId: undefined,
    }))
    expect(s.preview.previewId).toBe(preview.previewId)
})
test('I-UI: reader selection, Warsaw summer time and back link on manual registration', async () => {
    const s = await setup(Register)
    expect(s.fullName).toBe('Jan Nowak')
    expect(s.readerOptions.map(r => r.id)).toEqual(['in', 'out'])
    s.date = '2026-07-14'
    s.time = '08:15'
    await settle()
    await s.onSubmit()
    expect(api.attendance.registerEmployeeAttendance).toHaveBeenCalledWith({ readerId: 'in', cardKey: 'card', dateTimeRead: Date.parse('2026-07-14T06:15Z') })
    expect(router.push).toHaveBeenCalledWith('/dashboard/attendance?employeeId=a')
})
test('I-UI: manual entry rejects missing and ambiguous DST times without persistence', async () => {
    const s = await setup(Register)
    for (const date of ['2026-03-29', '2026-10-25']) {
        Object.assign(s.state, { date, time: '02:30' })
        await s.onSubmit()
    }
    expect(api.attendance.registerEmployeeAttendance).not.toHaveBeenCalled()
    expect(toast.add).toHaveBeenCalledTimes(2)
    expect(s.isLoading).toBe(false)
})
test('I-UI: missing exit reader shows configuration error and releases loading flag', async () => {
    api.cardReader.list.mockResolvedValueOnce({ readers: [{ type: 'ENTRY', id: 'in' }] })
    const s = await setup(Register)
    expect(toast.add).toHaveBeenCalledWith(expect.objectContaining({ color: 'error' }))
    expect(s.isLoading).toBe(false)
})
test('I-UI: employment maps selected type and open end, failure keeps edit screen', async () => {
    const s = await setup(Assign)
    expect(s.employmentTypes).toEqual([{ id: 'f', label: 'etat' }])
    s.startDate = '2026-02-01'
    await settle()
    s.state.employmentTypeId = 'f'
    api.employment.assignToEmployee.mockRejectedValueOnce(Error('overlap'))
    await s.onSubmit({ data: s.state })
    expect(report).toHaveBeenCalled()
    expect(router.push).not.toHaveBeenCalled()
    await s.onSubmit({ data: s.state })
    expect(api.employment.assignToEmployee).toHaveBeenLastCalledWith({ employeeId: 'a', employmentTypeId: 'f', startDate: '2026-02-01', endDate: null })
    expect(router.push).toHaveBeenCalledWith('/dashboard/employees/a')
})
test('I-UI: monthly report formats business days, null punches and hour summaries', async () => {
    const s = await setup(Monthly)
    expect(api.attendance.generateMonthlyReportForEmployee).toHaveBeenCalledWith({ employeeId: 'a', month: '02', year: '2026' })
    for (const [type, label] of Object.entries({ Saturday: 'Sobota', Sunday: 'Niedziela', Holiday: 'Dzień wolny', Workday: 'Dzień roboczy', X: 'X' }))
        expect(cell(s, 'type', { type })).toBe(label)
    expect(cell(s, 'Do przepracowania', shift)).toBe('8h 0min')
    expect(cell(s, 'Przepracowane', shift)).toBe('7h 55min')
    expect(cell(s, 'shortBreakTime', { shortBreakTime: 68 })).toBe('1h 8min')
    expect(cell(s, 'startTime', { startTime: 'N/A' })).toBe('-')
    expect(cell(s, 'endTime', { endTime: '15:30' })).toBe('15:30')
})
test('I-UI: CSV, two PDFs and JSON use session, proper suffix and release all object URLs', async () => {
    const s = await setup(Monthly)
    for (const method of ['downloadCsvReport', 'downloadPdfReport', 'downloadAttendanceList', 'downloadSummary']) await s[method]()
    expect(links.map(name => name.split('.').at(-1))).toEqual(['csv', 'pdf', 'pdf', 'json'])
    for (const [url, options] of download.mock.calls) {
        expect(url).toMatch(/\/a\/2026\/02$/)
        expect(options.credentials).toBe('include')
    }
    expect(revoke).toHaveBeenCalledTimes(4)
    expect(document.querySelector('a')).toBeNull()
})
test('I-UI: error responses and network outages never initiate a report download', async () => {
    const s = await setup(Monthly)
    for (const method of ['downloadCsvReport', 'downloadPdfReport', 'downloadAttendanceList', 'downloadSummary']) {
        download.mockResolvedValueOnce({ ok: false, statusText: 'Denied' })
        await s[method]()
        download.mockRejectedValueOnce(Error('offline'))
        await s[method]()
    }
    expect(toast.add).toHaveBeenCalledTimes(4)
    expect(report).toHaveBeenCalledTimes(4)
    expect(links).toEqual([])
})
test('I-UI: month already padded by caller does not acquire a third digit', async () => {
    route.query.month = '02'
    await setup(Monthly)
    expect(api.attendance.generateMonthlyReportForEmployee.mock.calls[0][0].month).toBe('02')
})
test('I-UI: printable leave ids are typed, persistent, idempotent and removable', async () => {
    const key = 'leaves:printed-request-ids'
    localStorage.setItem(key, '["a",null,5]')
    const s = await setup(Requests)
    expect(s.printedLeaveIds).toEqual(['a'])
    s.setLeavePrinted('b', true)
    s.setLeavePrinted('b', true)
    s.setLeavePrinted('a', false)
    expect(JSON.parse(localStorage.getItem(key))).toEqual(['b'])
    await s.downloadLeaveRequestDOC('b')
    expect(links).toEqual(['Wniosek_Urlopowy_b.docx'])
})
test('I-UI: invalid storage and quota error keep printed status unchanged', async () => {
    localStorage.setItem('leaves:printed-request-ids', '{}')
    const s = await setup(Requests)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw Error('quota') })
    s.setLeavePrinted('a', true)
    expect(s.printedLeaveIds).toEqual([])
    expect(toast.add).toHaveBeenCalledTimes(2)
})
test('I-UI: manager filters by surname, updates approval, refreshes and handles failed rejection', async () => {
    const s = await setup(Requests)
    s.searchQuery = 'now'
    await settle()
    expect(s.filteredLeaves.map(x => x.id)).toEqual(['a'])
    await s.changeLeaveStatus('approve', 'a')
    expect(api.leave.approve).toHaveBeenCalledWith({ leaveId: 'a' })
    await s.changeLeaveStatus('disapprove', 'b')
    expect(api.leave.disapprove).toHaveBeenCalledWith({ leaveId: 'b' })
    expect(api.leave.getAllForMonth).toHaveBeenCalledTimes(3)
    api.leave.disapprove.mockRejectedValueOnce(Error('conflict'))
    await s.changeLeaveStatus('disapprove', 'b')
    expect(report).toHaveBeenCalledOnce()
    expect(s.isLoading).toBe(false)
})
test('I-UI: switching to February on January 31 still requests February', async () => {
    const s = await setup(Requests)
    s.currentDate = new Date(2026, 0, 31)
    await s.setNewDate(1)
    expect(api.leave.getAllForMonth).toHaveBeenLastCalledWith({ year: 2026, month: 2 })
})
