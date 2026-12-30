// @vitest-environment jsdom
import { test, expect, vi, beforeEach } from 'vitest'
import { FetchError } from 'ofetch'
import { api, router, route, toast, report, setup, settle } from '../fixtures/view.mjs'
import Department from '../../components/dashboard/departments/CreateDepartmentForm.vue'
import Employee from '../../components/dashboard/employees/CreateEmployeeForm.vue'
import Employment from '../../components/dashboard/employment/CreateEmploymentTypeForm.vue'
import Holiday from '../../components/dashboard/holiday/CreateHolidayForm.vue'
import Invitation from '../../components/dashboard/invites/CreateInviteForm.vue'
import Reader from '../../components/dashboard/readers/CreateReaderForm.vue'
import Adjustment from '../../components/dashboard/workdayAdjustments/CreateWorkdayAdjustmentForm.vue'
import Card from '../../components/dashboard/cards/AssignCardForm.vue'
import Hours from '../../components/dashboard/employment/SetWorkingHoursForm.vue'
import AddLeave from '../../components/dashboard/leaves/AddLeaveForm.vue'
import Request from '../../components/leaves/request/RequestLeaveForm.vue'
import { LeaveTypes } from '../../constants/leaveTypes'
import { CreateEmployeeSchema } from '../../types/schemas/employee'

const employeeId = 'c0d8dfce-338f-4989-b5c5-c7c34260aba2'
const dep = { id: '106d984c-ebd6-4473-8015-0d94b09c6c56', name: 'Kadry' }
const person = { firstName: 'Ada', middleName: null, lastName: 'Nowak', departmentId: dep.id }
const user = { id: 'user', email: 'lab@example.invalid' }
const contract = { name: 'Pełny', workingHours: 8, breakTimeMinutes: 15 }
const adjustment = { date: '2026-02-13', type: 'EARLY_END', time: '13:00', reason: 'Lab' }
const event = data => ({ data, preventDefault: vi.fn() })
const failed = status => {
    const err = new FetchError('mock')
    Object.defineProperty(err, 'statusCode', { value: status })
    return err
}
beforeEach(() => {
    route.query = { employeeId }
    vi.stubGlobal('useSessionStore', () => ({ session: { department: dep } }))
    api.employee = { create: vi.fn(), getByDepartment: vi.fn(async () => ({ employees: [{ ...person, id: employeeId }] })) }
    api.department = { create: vi.fn(), getAllDepartments: vi.fn(async () => ({ departments: [dep] })) }
    api.user = { getUserByRole: vi.fn(async () => ({ users: [user, { id: 'taken', department: dep }] })) }
    api.roles = { getAll: vi.fn(async () => ({ roles: [{ id: 'role', name: 'user' }] })) }
    api.auth = { createInvite: vi.fn() }
    api.employment = { create: vi.fn(), setPreferredWorkingHoursForEmployee: vi.fn() }
    api.workdayAdjustment = { create: vi.fn() }
    api.card = { assignCardToEmployee: vi.fn() }
    api.cardReader = { create: vi.fn() }
    api.holiday = { add: vi.fn() }
    api.leave = { add: vi.fn(), request: vi.fn() }
})
test('I-UI: department filters assigned owners, submits free owner and displays warning for empty roster', async () => {
    const s = await setup(Department)
    expect(s.leaveRequesters).toEqual([{ id: user.id, label: user.email }])
    const values = { name: 'Magazyn', userId: user.id }
    Object.assign(s.state, values)
    await s.onSubmit(event(values))
    expect(api.department.create).toHaveBeenCalledWith(values)
    expect(router.push).toHaveBeenCalledWith('/dashboard/departments')
    api.user.getUserByRole.mockResolvedValueOnce({ users: [] })
    await setup(Department)
    expect(toast.add).toHaveBeenLastCalledWith(expect.objectContaining({ color: 'error' }))
})
test('I-UI: employee trims first and last names, normalizes absent middle name and selects department', async () => {
    const s = await setup(Employee)
    expect(s.departments).toEqual([{ id: dep.id, label: dep.name }])
    const data = CreateEmployeeSchema.parse({ ...person, firstName: ' Ada ', lastName: ' Nowak ', middleName: '' })
    await s.onSubmit(event(data))
    expect(api.employee.create).toHaveBeenCalledWith(person)
    expect(router.push).toHaveBeenCalledWith('/dashboard/employees')
})
test('I-UI: invitation role options, transient rejection and retry with same target', async () => {
    const s = await setup(Invitation)
    expect(s.roles).toEqual([{ id: 'role', label: 'user' }])
    const input = { email: user.email, roleId: 'role' }
    api.auth.createInvite.mockRejectedValueOnce(Error('conflict'))
    await s.onSubmit(event(input))
    expect(report).toHaveBeenCalled()
    expect(s.isLoading).toBe(false)
    expect(router.push).not.toHaveBeenCalled()
    await s.onSubmit(event(input))
    expect(api.auth.createInvite).toHaveBeenLastCalledWith(input)
    expect(router.push).toHaveBeenCalledWith('/dashboard/invites')
})
const forms = [
    ['contract hours and paid break', Employment, 'employment', 'create', contract, 'employment'],
    ['reader with IPv4 address', Reader, 'cardReader', 'create', { name: 'Lab', type: 'ENTRY', readerIp: '127.0.0.1' }, 'readers'],
    ['fixed annual holiday', Holiday, 'holiday', 'add', { date: '2026-12-25', isFixed: true, name: 'Wolne' }, 'holidays'],
    ['temporary shorter day', Adjustment, 'workdayAdjustment', 'create', adjustment, 'workday-adjustments'],
    ['card retaining leading zeroes', Card, 'card', 'assignCardToEmployee', { cardKey: '007', employeeId }, 'employees/' + employeeId],
    ['open schedule', Hours, 'employment', 'setPreferredWorkingHoursForEmployee', { employeeId, startTime: '07:25', startDate: '2026-01-02', endDate: null }, 'employees/' + employeeId],
    ['bereavement with reason', AddLeave, 'leave', 'add', { employeeId, startDate: '2026-02-11', endDate: '2026-02-12', type: LeaveTypes.BEREAVEMENT, reason: 'Lab' }, 'employees/' + employeeId],
]
for (const [label, component, service, method, data, target] of forms) {
    test('I-UI: save ' + label + ' after rejected first submission', async () => {
        const s = await setup(component)
        for (const name of ['date', 'time', 'startTime', 'startDate', 'endDate']) {
            if (data[name] && name in s) s[name] = data[name]
        }
        await settle()
        if (data.date) expect(s.state.date).toBe(data.date)
        if (data.time) expect(s.state.time).toBe(data.time)
        if (data.startTime) expect(s.state.startTime).toBe(data.startTime)
        const send = api[service][method]
        send.mockRejectedValueOnce(Error('offline'))
        await s.onSubmit(event(data))
        expect(report).toHaveBeenCalled()
        expect(router.push).not.toHaveBeenCalled()
        expect(s.isLoading).toBe(false)
        await s.onSubmit(event(data))
        expect(send).toHaveBeenLastCalledWith(data)
        expect(router.push).toHaveBeenCalledWith('/dashboard/' + target)
        expect(toast.add).toHaveBeenLastCalledWith(expect.objectContaining({ color: 'success' }))
    })
}
test('I-UI: request requires department and both dates, correct employee options', async () => {
    vi.stubGlobal('useSessionStore', () => ({ session: {} }))
    await setup(Request)
    expect(api.employee.getByDepartment).not.toHaveBeenCalled()
    vi.stubGlobal('useSessionStore', () => ({ session: { department: dep } }))
    const s = await setup(Request)
    expect(s.employees).toEqual([{ id: employeeId, label: 'Ada Nowak' }])
    expect(api.employee.getByDepartment).toHaveBeenCalledWith({ departmentId: dep.id })
    s.state.employeeId = employeeId
    s.selectedDates = { start: new Date(2026, 1, 10) }
    await s.onSubmit(event(s.state))
    expect(api.leave.request).not.toHaveBeenCalled()
    expect(toast.add).toHaveBeenLastCalledWith(expect.objectContaining({ title: 'Wymagane daty' }))
})
test('I-UI: same-day leave sends calendar dates and resets only after success', async () => {
    const s = await setup(Request)
    vi.useFakeTimers()
    s.state.employeeId = employeeId
    s.selectedDates = { start: new Date(2026, 1, 10), end: new Date(2026, 1, 10) }
    api.leave.request.mockRejectedValueOnce(failed(403)).mockRejectedValueOnce(failed(409))
    for (const pattern of [/ETATU/i, /koliduje/]) {
        await s.onSubmit(event(s.state))
        expect(s.isSent).toBe(false)
        expect(s.state.employeeId).toBe(employeeId)
        expect(toast.add.mock.calls.at(-1)[0].description).toMatch(pattern)
    }
    await s.onSubmit(event(s.state))
    expect(api.leave.request).toHaveBeenLastCalledWith(expect.objectContaining({
        employeeId, startDate: '2026-02-10', endDate: '2026-02-10', type: LeaveTypes.VACATION,
    }))
    expect(s.state.employeeId).toBe('')
    expect(s.selectedDates.start).toBeUndefined()
    vi.clearAllTimers()
})
test('I-UI: add leave distinguishes employment and overlapping conflicts', async () => {
    const s = await setup(AddLeave)
    for (const [status, message] of [[403, /etatu/], [409, /podanym okresie/]]) {
        api.leave.add.mockRejectedValueOnce(failed(status))
        await s.onSubmit(event(forms.at(-1)[4]))
        expect(toast.add.mock.calls.at(-1)[0].description).toMatch(message)
        expect(s.isLoading).toBe(false)
    }
    expect(router.push).not.toHaveBeenCalled()
})
