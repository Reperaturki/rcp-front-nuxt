// @vitest-environment jsdom
import { test, expect, vi, beforeEach } from 'vitest'
import { api, router, route, toast, report, download, links, revoke, setup, settle, cell } from '../fixtures/view.mjs'
import Staff from '../../pages/dashboard/employees/index.vue'
import Departments from '../../pages/dashboard/departments/index.vue'
import Jobs from '../../pages/dashboard/employment/index.vue'
import Cards from '../../pages/dashboard/cards/index.vue'
import Readers from '../../pages/dashboard/readers/index.vue'
import Invites from '../../pages/dashboard/invites/index.vue'
import Holidays from '../../pages/dashboard/holidays/index.vue'
import Dashboard from '../../pages/dashboard/index.vue'
import Serial from '../../pages/dashboard/serial-operations/index.vue'
import Daily from '../../pages/dashboard/attendance/daily.vue'
import Monthly from '../../pages/dashboard/attendance/index.vue'
import Unknown from '../../pages/dashboard/attendance/unregistered.vue'
import TravelTimes from '../../pages/dashboard/travel-times.vue'

const dep = { id: 'd', name: 'Kadry' }
const person = { id: 'p', firstName: 'Ada', lastName: 'Nowak', department: dep, cards: [{ id: 'c', key: '07' }] }
const reader = { id: 'r', name: 'Portiernia', readerIp: null, type: 'ENTRY', department: dep }
const entry = { id: 'one', employee: person, reader, card: person.cards[0], timestamp: '2026-02-10T23:15:00Z', metadata: { action: 'ENTRY' } }
const exit = { ...entry, id: 'two', timestamp: '2026-02-11T07:15:00Z', metadata: { action: 'EXIT' } }
const load = value => vi.fn(async () => structuredClone(value))
beforeEach(() => {
    api.employee = { getAll: load({ employees: [person, { ...person, id: 'b', lastName: 'Żak' }], count: 2 }) }
    api.attendance = {
        getMonthlyAttendanceForEmployee: load({ count: 2, attendances: [entry, exit] }),
        deleteEmployeeAttendance: vi.fn(),
        getAttendanceForDate: load({ attendances: [entry, exit, { ...exit, id: 'late', timestamp: '2026-02-11T23:00:00Z' }] }),
        getUnregisteredCardReads: load([{ cardKey: '007', readerId: 'r', timestamp: 10000, reason: 'CARD_NOT_FOUND' }]),
    }
    api.department = { getAllDepartments: load({ departments: [dep] }) }
    api.employment = { getAllType: load({ employmentTypes: [{ id: 'job', name: 'Pełny', workingHours: 8, breakTimeMinutes: 15 }] }) }
    api.card = { getAllCards: load({ cards: [{ ...person.cards[0], employee: person }], count: 202 }) }
    api.cardReader = { list: load({ readers: [reader], count: 1 }) }
    api.auth = { listInvites: load([
        { id: 'accepted', accepted: true, acceptedAt: '2026-02-01' },
        { id: 'old', accepted: false, expiresAt: '2020-01-01' },
        { id: 'new', accepted: false, expiresAt: '2099-12-31' },
    ]) }
    api.holiday = { getForYear: load([{ id: 'late', date: '01.12.2026' }, { id: 'early', date: '15.02.2026' }]), delete: vi.fn() }
    api.statistics = { getSummary: load({ employeeCount: 6, attendanceCount: 8, activeCardsCount: 5, daysWithAttendance: 4 }),
        getAttendanceChartData: load({ labels: ['pn', 'wt'], data: [0, 3] }) }
})
test('I-UI: dashboard preserves zeroes and maps attendance counts to daily labels', async () => {
    const s = await setup(Dashboard)
    expect([s.employeeCount, s.attendanceCount, s.activeCardsCount, s.daysWithAttendance]).toEqual([6, 8, 5, 4])
    expect(s.chartDataset.labels).toEqual(['pn', 'wt'])
    expect(s.chartDataset.datasets[0].data).toEqual([0, 3])
})
test('I-UI: staff directory searches by surname, links to person and department, resets matches', async () => {
    const s = await setup(Staff)
    s.searchQuery = 'żA'
    await settle()
    expect(s.filteredEmployees.map(p => p.id)).toEqual(['b'])
    s.searchQuery = ''
    await settle()
    expect(s.filteredEmployees).toHaveLength(2)
    for (const key of ['id', 'firstName', 'lastName', 'middleName']) expect(cell(s, key, person).props.to).toBe('/dashboard/employees/p')
    expect(cell(s, 'department', person).props.to).toBe('/dashboard/departments/d')
})
test('I-UI: department name links to the department id', async () => {
    const d = await setup(Departments)
    expect(cell(d, 'name', d.departments[0]).props.to).toBe('/dashboard/departments/d')
})
test('I-UI: travel times mirror one editable value per pair and save only changed pairs', async () => {
    const departments = [dep, { id: 'b', name: 'Biuro' }, { id: 'c', name: 'Centrala' }]
    api.department.getTravelTimes = load({
        departments, travelTimes: [{ departmentAId: 'b', departmentBId: dep.id, minutes: 10 }],
    })
    api.department.updateTravelTimes = vi.fn()
    const s = await setup(TravelTimes)
    const cell = s.rows[0].cells[1]
    expect(cell.editable).toBe(true)
    expect(s.rows[1].cells[0]).toMatchObject({ editable: false, key: cell.key })
    expect(s.values[cell.key]).toBe('10')
    s.values[cell.key] = '-1'
    await s.save()
    expect(api.department.updateTravelTimes).not.toHaveBeenCalled()
    s.reset()
    expect(s.values[cell.key]).toBe('10')
    s.values[cell.key] = ''
    s.values[s.rows[0].cells[2].key] = '0'
    await s.save()
    expect(api.department.updateTravelTimes).toHaveBeenCalledWith({ travelTimes: [
        { departmentAId: dep.id, departmentBId: 'b', minutes: null },
        { departmentAId: dep.id, departmentBId: 'c', minutes: 0 },
    ] })
    expect(s.changes).toEqual([])
})
test('I-UI: contract links to matching break details', async () => {
    const j = await setup(Jobs)
    expect(cell(j, 'name', j.employmentTypes[0]).props.to).toBe('/dashboard/employment/job')
    expect(j.employmentTypes[0].breakTimeMinutes).toBe(15)
})
test('I-UI: readers distinguish entry, exit and two-way devices, missing IP is explicit', async () => {
    const s = await setup(Readers)
    expect(s.total).toBe(1)
    expect(cell(s, 'name', s.readers[0]).props.to).toBe('/dashboard/readers/r')
    expect(cell(s, 'readerIp', reader)).toBe('-')
    expect(cell(s, 'department', reader)).toBe(dep.name)
    expect(cell(s, 'department', { department: null })).toBe('Brak przypisania')
    expect(['ENTRY','EXIT','BOTH'].map(type => cell(s, 'type', { type }))).toEqual(['WEJŚCIOWY','WYJŚCIOWY','OBUSTRONNY'])
})
test('I-UI: page three requests offset 200 for the card table', async () => {
    const c = await setup(Cards)
    c.page = 3
    await c.fetchCards()
    expect(api.card.getAllCards.mock.calls.at(-1)[0].offset).toBe(200)
    expect(c.total).toBe(202)
    expect(cell(c, 'key', c.cards[0]).props.to).toBe('/dashboard/cards/c')
    expect(cell(c, 'employee', c.cards[0]).props.to).toBe('/dashboard/employees/p')
})
test('I-UI: invites show distinct accepted, expired and pending badges', async () => {
    const s = await setup(Invites)
    expect(s.invites.map(row => cell(s, 'Status', row).props.color)).toEqual(['success', 'error', 'neutral'])
})
test('I-UI: sort holiday by Polish date, reload after delete and switch year', async () => {
    const s = await setup(Holidays)
    expect(s.holidays.map(x => x.id)).toEqual(['early','late'])
    api.holiday.getForYear.mockResolvedValueOnce([{ id: 'late', date: '01.12.2026' }])
    await s.deleteHoliday('early')
    expect(api.holiday.delete).toHaveBeenCalledWith({ id: 'early' })
    expect(s.holidays.map(x => x.id)).toEqual(['late'])
    await s.setNewDate(2025)
    expect(api.holiday.getForYear).toHaveBeenLastCalledWith({ year: 2025 })
})
test('I-UI: unregistered card distinguishes missing assignment and missing card', async () => {
    const s = await setup(Unknown)
    const row = s.unregisteredReads[0]
    expect(cell(s, 'readerId', row).props.to).toBe('/dashboard/readers/r')
    expect(cell(s, 'reason', row)).toMatch(/Nie znaleziono/)
    expect(cell(s, 'reason', { reason: 'NO_EMPLOYEE' })).toMatch(/nie przypisana/)
})
test('I-UI: daily report includes only Warsaw calendar day and preserves prior date on clearing', async () => {
    route.query.date = '2026-02-11'
    const s = await setup(Daily)
    expect(api.attendance.getAttendanceForDate).toHaveBeenCalledWith({ date: '2026-02-11' })
    expect(s.dataForTable.map(x => [x.id, x.action])).toEqual([['one', 'Wejście'], ['two', 'Wyjście']])
    expect(cell(s, 'employee', entry).props.to).toBe('/dashboard/employees/p')
    expect(cell(s, 'employee', { employee: null })).toBe('-')
    s.selectedDate = null
    await settle()
    expect(s.selectedDate.toString()).toBe('2026-02-11')
})
test('I-UI: employee query, monthly navigation and delete update table only after API success', async () => {
    route.query.employeeId = person.id
    const s = await setup(Monthly)
    s.currentDate = new Date(2026, 0, 10)
    await s.setNewDate(1)
    expect(api.attendance.getMonthlyAttendanceForEmployee).toHaveBeenLastCalledWith({ employeeId: 'p', year: '2026', month: '02' })
    expect(s.dataForTable.map(x => x.action)).toEqual(['Wejście', 'Wyjście'])
    s.seeMonthlyReport()
    expect(router.push.mock.calls[0][0].query).toMatchObject({ employeeId: 'p', name: 'Ada Nowak', month: '2' })
    s.addAttendance()
    expect(router.push.mock.calls[1][0].query.cardKey).toBe('07')
    api.attendance.deleteEmployeeAttendance.mockRejectedValueOnce(Error('conflict'))
    await s.deleteAttendance('one')
    expect(s.total).toBe(2)
    await s.deleteAttendance('one')
    expect(s.total).toBe(1)
    expect(s.dataForTable.map(x => x.id)).toEqual(['two'])
})
test('I-UI: month change without employee is blocked and failed fetch must release spinner', async () => {
    const s = await setup(Monthly)
    await s.setNewDate(1)
    expect(toast.add).toHaveBeenCalled()
    expect(api.attendance.getMonthlyAttendanceForEmployee).not.toHaveBeenCalled()
    api.attendance.getMonthlyAttendanceForEmployee.mockRejectedValueOnce(Error('offline'))
    s.selectedEmployeeId = 'p'
    await settle()
    expect(report).toHaveBeenCalledOnce()
    expect(s.isLoading).toBe(false)
})
test('I-UI: manual attendance action handles employee with no active card without throwing', async () => {
    route.query.employeeId = person.id
    api.employee.getAll.mockResolvedValueOnce({ employees: [{ ...person, cards: [] }], count: 1 })
    const s = await setup(Monthly)
    expect(() => s.addAttendance()).not.toThrow()
    expect(router.push).not.toHaveBeenCalled()
})
test('I-UI: changing selection before a slow response keeps the latest employee data', async () => {
    const pending = Promise.withResolvers()
    api.attendance.getMonthlyAttendanceForEmployee.mockReturnValueOnce(pending.promise)
    const s = await setup(Monthly)
    s.selectedEmployeeId = 'p'
    await settle()
    s.selectedEmployeeId = 'b'
    await settle()
    pending.resolve({ count: 1, attendances: [{ ...entry, id: 'old' }] })
    await settle()
    expect(s.dataForTable.map(r => r.id)).toEqual(['one', 'two'])
})
test('I-UI: an old request error cannot stop the next month loading', async () => {
    const s = await setup(Monthly)
    const previous = Promise.withResolvers()
    const current = Promise.withResolvers()
    api.attendance.getMonthlyAttendanceForEmployee
        .mockReturnValueOnce(previous.promise)
        .mockReturnValueOnce(current.promise)
    s.selectedEmployeeId = 'p'
    await settle()
    const loading = s.setNewDate(s.currentDate.getMonth() + 1)
    previous.reject(Error('offline'))
    await settle()
    expect(report).not.toHaveBeenCalled()
    expect(s.isLoading).toBe(true)
    current.resolve({ count: 1, attendances: [entry] })
    await loading
    expect(s.isLoading).toBe(false)
    expect(s.dataForTable.map(row => row.id)).toEqual(['one'])
})
test('I-UI: all-staff export supports both PDFs and JSON using padded month and revokes URLs', async () => {
    const s = await setup(Serial)
    s.currentDate = new Date(2026, 1, 10)
    for (const method of ['downloadReportForEveryone','downloadAttendanceListForEveryone','downloadSummaryForEveryone']) await s[method]()
    expect(links.map(name => name.split('.').at(-1))).toEqual(['pdf', 'pdf', 'json'])
    expect(download.mock.calls.map(([url]) => url.split('monthly-report/')[1])).toEqual([
        'everyone/pdf/2026/02','attendance-list/everyone/pdf/2026/02','summary/everyone/json/2026/02',
    ])
    expect(revoke).toHaveBeenCalledTimes(3)
    expect(s.isLoading).toBe(false)
})
test('I-UI: reject future reports, suppress download after 403 and release busy indicator', async () => {
    const s = await setup(Serial)
    await s.setNewDate(new Date().getMonth() + 1)
    expect(toast.add).toHaveBeenCalledWith(expect.objectContaining({ color: 'error' }))
    download.mockResolvedValue({ ok: false, statusText: 'Denied' })
    for (const method of ['downloadReportForEveryone','downloadAttendanceListForEveryone','downloadSummaryForEveryone']) await s[method]()
    expect(toast.add).toHaveBeenCalledTimes(4)
    expect(links).toEqual([])
    expect(s.isLoading).toBe(false)
})
test('I-UI: generated holidays have no delete action, persisted dates handle failure and retry', async () => {
    const s = await setup(Holidays)
    const row = { date: '01.05.2026', name: 'Święto Pracy' }
    expect(cell(s, 'id', row)).toBe('-')
    expect(cell(s, 'createdAt', row)).toBe('-')
    expect(cell(s, 'name', row)).toBe(row.name)
    expect(cell(s, 'date', row)).toBe('1.05.2026')
    expect(cell(s, 'Akcje', row)).toBeUndefined()
    const saved = { ...row, id: 'm', createdAt: '2026-03-29T01:30:00Z' }
    expect(cell(s, 'id', saved)).toBe('#m')
    expect(cell(s, 'createdAt', saved)).toContain('03:30')
    const remove = cell(s, 'Akcje', saved).props.onClick
    api.holiday.delete.mockRejectedValueOnce(Error('conflict'))
    await remove()
    expect(report).toHaveBeenCalledOnce()
    expect(api.holiday.getForYear).toHaveBeenCalledOnce()
    await remove()
    expect(api.holiday.delete).toHaveBeenLastCalledWith({ id: 'm' })
    expect(api.holiday.getForYear).toHaveBeenCalledTimes(2)
    api.holiday.getForYear.mockRejectedValueOnce(Error('offline'))
    await s.setNewDate(2027)
    expect(report).toHaveBeenCalledTimes(2)
    expect(s.isLoading).toBe(false)
})
test('I-UI: directory date columns use Warsaw time across the daylight-saving transition', async () => {
    const row = { id: 'x', createdAt: '2026-03-29T00:30:00Z', updatedAt: '2026-03-29T01:30:00Z' }
    for (const [component, path] of [[Jobs,'employment'],[Departments,'departments'],[Readers,'readers']]) {
        const s = await setup(component)
        expect(cell(s,'id',row).props.to).toBe('/dashboard/' + path + '/x')
        expect(cell(s,'createdAt',row)).toContain('01:30')
        if (component !== Readers) expect(cell(s,'updatedAt',row)).toContain('03:30')
    }
})
test('I-UI: invitation links, role and issue date stay attached to the invited account', async () => {
    const s = await setup(Invites)
    const row = { id: 'new', role: { name: 'leavesViewer' }, email: 'lab@example.invalid',
        createdAt: '2026-01-01T10:00:00Z', updatedAt: '2026-01-15T10:00:00Z' }
    expect(cell(s,'ID',row).props.to).toBe('/dashboard/invites/new')
    expect(cell(s,'role',row)).toBe('leavesViewer')
    expect(cell(s,'email',row)).toBe(row.email)
    for (const key of ['createdAt','updatedAt']) expect(cell(s,key,row)).toContain(new Date(row[key]).toLocaleDateString())
})
test('I-UI: daily list renders midnight crossing and keeps navigation on daily reads', async () => {
    route.query.date = '2026-02-11'
    const s = await setup(Daily)
    const row = s.dataForTable[0]
    expect(cell(s, 'id', row).children).toBe('#one')
    expect(cell(s, 'date', row)).toContain('00:15')
    expect(cell(s, 'action', row)).toBe('Wejście')
    expect(s.breadcrumbItems.at(-1).to).toBe('/dashboard/attendance/daily')
})
