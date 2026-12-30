// @vitest-environment jsdom
import { test, expect, vi, beforeEach } from 'vitest'
import { api, router, route, toast, report, download, links, revoke, setup, settle, cell } from '../fixtures/view.mjs'
import Viewer from '../../pages/leaves/view/index.vue'
import Manager from '../../pages/leaves/managment/index.vue'
import ViewerList from '../../pages/leaves/view/requests/index.vue'
import Add from '../../pages/leaves/managment/add/index.vue'
import Serial from '../../pages/leaves/managment/serial-operations/index.vue'
import Attendance from '../../pages/leaves/managment/attendance/index.vue'
import Monthly from '../../pages/leaves/managment/attendance/monthly-report.vue'
import { FetchError } from 'ofetch'
import { LeaveTypes } from '../../constants/leaveTypes'

const calendar = vi.hoisted(() => ({ events: new Map() }))
vi.mock('@schedule-x/vue', () => ({ ScheduleXCalendar: {} }))
vi.mock('@schedule-x/event-modal', () => ({ createEventModalPlugin: () => ({}) }))
vi.mock('@schedule-x/events-service', () => ({ createEventsServicePlugin: () => ({
    getAll: () => [...calendar.events.values()],
    remove: id => calendar.events.delete(id),
    add: event => calendar.events.set(event.id, event),
}) }))
vi.mock('@schedule-x/calendar', () => ({
    createCalendar: opts => opts, createViewMonthAgenda: vi.fn(), createViewMonthGrid: vi.fn(), createViewDay: vi.fn(),
}))
const dep = { id: 'd', name: 'Kadry' }
const employee = { id: 'c0d8dfce-338f-4989-b5c5-c7c34260aba2', firstName: 'Ada', lastName: 'Nowak', department: dep }
const accepted = { id: 'ok', employee, isApproved: true, rejectedAt: null, type: LeaveTypes.VACATION, startDate: '2026-02-10', endDate: '2026-02-11' }
const all = [accepted, { ...accepted, id: 'pending', isApproved: false },
    { ...accepted, id: 'declined', rejectedAt: '2026-02-01' },
    { ...accepted, id: 'other', employee: { ...employee, lastName: 'Test', department: { id: 'x' } } }]
const row = { date: '11.02.2026', type: 'Holiday', workedHours: 2, workedMinutes: 45, requiredHours: 0, requiredMinutes: 0 }
beforeEach(() => {
    calendar.events.clear()
    api.department = { getAllDepartments: vi.fn(async () => ({ departments: [dep] })) }
    api.employee = { getAll: vi.fn(async () => ({ employees: [employee] })) }
    api.leave = { getAllForMonth: vi.fn(async () => ({ leaves: all })), add: vi.fn() }
    api.attendance = {
        getMonthlyAttendanceForEmployee: vi.fn(async () => ({ count: 1, attendances: [{ id: 'a', timestamp: '2026-02-11T08:00:00Z', card: { id: 'c' }, metadata: { action: 'EXIT' } }] })),
        generateMonthlyReportForEmployee: vi.fn(async () => ({ reportData: [row] })),
    }
})
for (const [label, component] of [['viewer', Viewer], ['manager', Manager]]) {
    test('I-UI: ' + label + ' calendar hides pending and rejected leave, filters department and reloads month', async () => {
        const s = await setup(component)
        expect(s.calendarApp.timezone).toBe('Europe/Warsaw')
        expect([...calendar.events.keys()]).toEqual(['ok', 'other'])
        expect(calendar.events.get('ok').start.toString()).toBe('2026-02-10')
        expect(calendar.events.get('ok').title).toContain('Ada Nowak')
        s.selectedDepartmentId = dep.id
        await settle()
        expect([...calendar.events.keys()]).toEqual(['ok'])
        api.leave.getAllForMonth.mockResolvedValueOnce({ leaves: [] })
        s.calendarApp.callbacks.onSelectedDateUpdate({ year: 2027, month: 1 })
        await settle()
        expect(api.leave.getAllForMonth).toHaveBeenLastCalledWith({ year: 2027, month: 1 })
        expect(calendar.events.size).toBe(0)
    })
}
test('I-UI: viewer list distinguishes approved, rejected and pending without edit controls', async () => {
    const s = await setup(ViewerList)
    expect(all.slice(0, 3).map(x => cell(s, 'isApproved', x).props.color)).toEqual(['success', 'warning', 'error'])
    expect(s.columns.some(x => x.id === 'actions')).toBe(false)
    s.searchQuery = 'Test'
    await settle()
    expect(s.filteredLeaves.map(r => r.id)).toEqual(['other'])
    s.currentDate = new Date(2026, 3, 10)
    await s.setNewDate(1)
    expect(s.searchQuery).toBe('')
    expect(api.leave.getAllForMonth).toHaveBeenLastCalledWith({ year: 2026, month: 2 })
    api.leave.getAllForMonth.mockRejectedValueOnce(Error('offline'))
    await s.loadLeaves(2026, 4)
    expect(report).toHaveBeenCalledOnce()
    expect(s.isLoading).toBe(false)
})
test('I-UI: manual leave requires dates and sends date picker selection to manager API', async () => {
    const s = await setup(Add)
    s.state.employeeId = employee.id
    const event = { preventDefault: vi.fn(), data: s.state }
    await s.onSubmit(event)
    expect(api.leave.add).not.toHaveBeenCalled()
    s.selectedDates = { start: new Date(2026, 1, 10), end: new Date(2026, 1, 11) }
    await s.onSubmit(event)
    expect(api.leave.add).toHaveBeenCalledWith(expect.objectContaining({ employeeId: employee.id, startDate: '2026-02-10', endDate: '2026-02-11' }))
    expect(router.push).toHaveBeenCalledWith('/leaves/managment')
})
test('I-UI: manager exports padded Optima month, suppresses failed download, frees URL', async () => {
    const s = await setup(Serial)
    s.currentDate = new Date(2026, 0, 10)
    await s.setNewDate(1)
    download.mockResolvedValueOnce({ ok: false, statusText: 'Denied' })
    await s.downloadMonthlyReportOTPIMA()
    expect(links).toHaveLength(0)
    expect(toast.add.mock.calls[0][0].color).toBe('error')
    await s.downloadMonthlyReportOTPIMA()
    expect(download.mock.calls[1][0]).toBe('/api/leave/report/xlsx/2026/02')
    expect(links).toEqual(['Raport_Miesieczny_urlopy_OPTIMA_2026_02.xlsx'])
    expect(revoke).toHaveBeenCalledOnce()
    expect(s.isLoading).toBe(false)
})
test('I-UI: leave manager attendance is read-only and links to manager monthly report', async () => {
    const s = await setup(Attendance)
    await s.setNewDate(1)
    expect(api.attendance.getMonthlyAttendanceForEmployee).not.toHaveBeenCalled()
    s.selectedEmployeeId = employee.id
    await settle()
    s.currentDate = new Date(2026, 0, 10)
    await s.setNewDate(1)
    expect(api.attendance.getMonthlyAttendanceForEmployee).toHaveBeenLastCalledWith({ employeeId: employee.id, month: '02', year: '2026' })
    expect(s.dataForTable[0].action).toBe('Wyjście')
    expect(s.deleteAttendance).toBeUndefined()
    s.seeMonthlyReport()
    expect(router.push.mock.calls[0][0]).toMatchObject({ path: '/leaves/managment/attendance/monthly-report', query: { employeeId: employee.id, month: '2' } })
})
test('I-UI: manager report formats off-days, time intervals, zero values and failed refresh', async () => {
    route.query = { name: 'Ada Nowak', year: '2026', month: '2', employeeId: employee.id }
    const s = await setup(Monthly)
    expect(api.attendance.generateMonthlyReportForEmployee).toHaveBeenCalledWith({ employeeId: employee.id, month: '02', year: '2026' })
    for (const [type, label] of Object.entries({ Saturday: 'Sobota', Sunday: 'Niedziela', Holiday: 'Dzień wolny', Workday: 'Dzień roboczy' }))
        expect(cell(s, 'type', { type })).toBe(label)
    expect(cell(s, 'Do przepracowania', row)).toBe('-')
    expect(cell(s, 'Przepracowane', row)).toBe('2h 45min')
    expect(cell(s, 'shortBreakTime', { shortBreakTime: 90 })).toBe('1h 30min')
    expect(cell(s, 'endTime', { endTime: 'N/A' })).toBe('-')
    expect(cell(s, 'startTime', { startTime: '08:00' })).toBe('08:00')
    api.attendance.generateMonthlyReportForEmployee.mockRejectedValueOnce(Error('offline'))
    await s.fetchMonthlyReport()
    expect(report).toHaveBeenCalledOnce()
})
test('I-UI: manual leave preserves selection on employment conflict, overlap and connectivity failure', async () => {
    const s = await setup(Add)
    s.selectedDates = { start: new Date(2026,1,1), end: new Date(2026,1,3) }
    const event = { preventDefault: vi.fn(), data: s.state }
    await s.onSubmit(event)
    expect(api.leave.add).not.toHaveBeenCalled()
    s.state.employeeId = employee.id
    for (const [statusCode, fragment] of [[403,'etatu'], [409,'w podanym okresie']]) {
        const error = new FetchError('rejected')
        Object.defineProperty(error,'statusCode',{ value: statusCode })
        api.leave.add.mockRejectedValueOnce(error)
        await s.onSubmit(event)
        expect(toast.add.mock.calls.at(-1)[0].description).toContain(fragment)
        expect(s.isLoading).toBe(false)
    }
    api.leave.add.mockRejectedValueOnce(new Error('offline'))
    await s.onSubmit(event)
    expect(report).toHaveBeenCalledOnce()
    expect(router.push).not.toHaveBeenCalled()
    expect(s.state.startDate).toBe('2026-02-01')
    expect(s.state.employeeId).toBe(employee.id)
})
test('I-UI: manager attendance releases spinner after failed request and keeps staff selector usable', async () => {
    const s = await setup(Attendance)
    api.attendance.getMonthlyAttendanceForEmployee.mockRejectedValueOnce(new Error('offline'))
    s.selectedEmployeeId = employee.id
    await settle()
    expect(report).toHaveBeenCalledOnce()
    expect(s.isLoading).toBe(false)
})
test('I-UI: manager must reach staff on the page beyond the 200-row limit', async () => {
    const rows = Array.from({ length: 201 }, (_,i) => ({ ...employee, id: 'e' + i }))
    api.employee.getAll.mockImplementation(async ({ offset, limit }) => ({
        count: rows.length, employees: rows.slice(offset, offset + limit),
    }))
    const s = await setup(Attendance)
    expect(s.employeesSelectItems.some(item => item.value === 'e200')).toBe(true)
})
