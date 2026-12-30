// @vitest-environment jsdom
import { test, expect, vi, beforeEach } from 'vitest'
import { FetchError } from 'ofetch'
import { api, router, route, toast, report, setup, settle, cell } from '../fixtures/view.mjs'
import Employee from '../../pages/dashboard/employees/[employee].vue'
import Department from '../../pages/dashboard/departments/[department].vue'
import Reader from '../../pages/dashboard/readers/[reader].vue'
import Invite from '../../pages/dashboard/invites/[invite].vue'
import Leave from '../../pages/dashboard/leaves/[leave].vue'
import Employment from '../../pages/dashboard/employment/[employment].vue'
import Adjustment from '../../pages/dashboard/workday-adjustments/[adjustment].vue'
import Card from '../../pages/dashboard/cards/[card].vue'
import { LeaveTypes } from '../../constants/leaveTypes'
import { LeaveStatuses } from '../../constants/leaveStatus'

const id = 'c0d8dfce-338f-4989-b5c5-c7c34260aba2'
const dep = { id: '106d984c-ebd6-4473-8015-0d94b09c6c56', name: 'Kadry', user: { id: 'owner' } }
const person = { id, firstName: 'Ada', middleName: null, lastName: 'Nowak', department: dep }
const reader = { id, name: 'Wejście', type: 'ENTRY', readerIp: '127.0.0.1' }
const invite = { id, email: 'lab@example.invalid', accepted: false, expiresAt: '2021-01-01' }
const leave = { id, employee: person, startDate: '2026-02-11', endDate: '2026-02-12', type: LeaveTypes.VACATION, isApproved: false, rejectedAt: null }
const event = data => ({ data, preventDefault: vi.fn() })
const load = value => vi.fn(async () => structuredClone(value))
beforeEach(() => {
    route.params = { card: id, employee: id, reader: id, invite: id, department: dep.id, leave: id, employment: id, adjustment: id }
    api.employee = { getOne: load(person), update: vi.fn(), delete: vi.fn() }
    api.department = { getAllDepartments: load({ departments: [dep] }), getDepartmentDetails: load(dep), update: vi.fn(), delete: vi.fn() }
    api.user = { getUserByRole: load({ users: [
        { id: 'owner', email: 'owner@example.invalid', department: dep },
        { id: 'taken', department: { id: 'another' } }, { id: 'free', email: 'free@example.invalid' },
    ] }) }
    api.employment = { unassignFromEmployee: vi.fn(), getTypeById: load({ id, name: 'Pełny' }), delete: vi.fn() }
    api.cardReader = { getById: load(reader), update: vi.fn(), delete: vi.fn(), restart: vi.fn() }
    api.card = { getCardById: load({ id, key: '007', employee: person }), deleteCard: vi.fn() }
    api.workdayAdjustment = { getById: load({ id, reason: 'Wolne' }), delete: vi.fn() }
    api.auth = { getInviteById: load(invite), removeInvite: vi.fn(), resendInvite: vi.fn() }
    api.leave = { getById: load(leave), updateAdmin: vi.fn() }
})
test('I-UI: employee update normalizes blank second name, fetches fresh details and removes assignment', async () => {
    const s = await setup(Employee)
    expect(s.updateEmployeeState.departmentId).toBe(dep.id)
    expect(s.departments).toEqual([{ id: dep.id, label: dep.name }])
    const data = { ...s.updateEmployeeState, firstName: 'Anna', middleName: '' }
    api.employee.getOne.mockResolvedValueOnce({ ...person, firstName: 'Anna' })
    await s.updateEmployee(event(data))
    expect(api.employee.update).toHaveBeenCalledWith({ ...data, middleName: null })
    expect(s.employee.firstName).toBe('Anna')
    await s.unassignEmployment('job')
    expect(api.employment.unassignFromEmployee).toHaveBeenCalledWith({ employeeId: id, employmentTypeId: 'job' })
    expect(s.breadcrumbItems).toHaveLength(3)
})
test('I-UI: cancel employee edit restores department from nested server response', async () => {
    const s = await setup(Employee)
    s.editable = true
    s.updateEmployeeState.departmentId = 'other'
    s.updateEmployeeState.lastName = 'New'
    s.cancelEdit()
    expect(s.editable).toBe(false)
    expect(s.updateEmployeeState.lastName).toBe(person.lastName)
    expect(s.updateEmployeeState.departmentId).toBe(dep.id)
})
test('I-UI: department owner choices include the current and unassigned accounts only', async () => {
    const s = await setup(Department)
    expect(s.leaveRequesters.map(r => r.id)).toEqual([undefined, 'owner', 'free'])
    s.updateDepartmentState.name = 'Other'
    s.cancelEdit()
    expect(s.updateDepartmentState).toMatchObject({ name: dep.name, userId: 'owner' })
    s.updateDepartmentState.userId = 'free'
    await s.onSubmit(event())
    expect(api.department.update).toHaveBeenCalledWith({ name: dep.name, userId: 'free', departmentId: dep.id })
    expect(api.department.getDepartmentDetails).toHaveBeenCalledTimes(2)
})
test('I-UI: reader cancel restores IP, edit and restart are isolated behind mocked API', async () => {
    const s = await setup(Reader)
    s.updateReaderState.readerIp = 'invalid'
    expect(s.canRestartReader).toBe(false)
    await s.restartReader()
    expect(api.cardReader.restart).not.toHaveBeenCalled()
    s.cancelEdit()
    expect(s.updateReaderState.readerIp).toBe(reader.readerIp)
    api.cardReader.restart.mockRejectedValueOnce(Error('offline'))
    await s.restartReader()
    expect(report).toHaveBeenCalled()
    expect(s.isRestarting).toBe(false)
    await s.restartReader()
    expect(api.cardReader.restart).toHaveBeenLastCalledWith({ readerIp: reader.readerIp })
    s.updateReaderState.type = 'EXIT'
    await s.onSubmit(event())
    expect(api.cardReader.update).toHaveBeenCalledWith({ readerId: id, name: reader.name, type: 'EXIT', readerIp: reader.readerIp })
})
test('I-UI: accepted invites cannot be resent or deleted, non-expired invite cannot be resent', async () => {
    api.auth.getInviteById.mockResolvedValueOnce({ ...invite, accepted: true })
    const s = await setup(Invite)
    await s.deleteInvite()
    await s.resendInvite()
    s.invite.accepted = false
    s.invite.expiresAt = '2099-12-31'
    await s.resendInvite()
    expect(api.auth.removeInvite).not.toHaveBeenCalled()
    expect(api.auth.resendInvite).not.toHaveBeenCalled()
    expect(toast.add).toHaveBeenCalledTimes(3)
})
test('I-UI: expired invitation can be resent with refreshed expiry', async () => {
    const s = await setup(Invite)
    api.auth.getInviteById.mockResolvedValueOnce({ ...invite, expiresAt: '2099-12-31' })
    await s.resendInvite()
    expect(api.auth.resendInvite).toHaveBeenCalledWith({ id })
    expect(s.invite.expiresAt).toBe('2099-12-31')
})
test('I-UI: edit leave dates, cancel, surface conflict, accept and refresh status', async () => {
    const s = await setup(Leave)
    expect(s.state.newStatus).toBe(LeaveStatuses.PENDING)
    s.startDate = '2026-02-10'
    s.endDate = '2026-02-15'
    await settle()
    expect(s.state.endDate).toBe('2026-02-15')
    s.cancelEdit()
    expect(s.state.startDate).toBe(leave.startDate)
    const error = new FetchError('conflict')
    Object.defineProperty(error, 'statusCode', { value: 409 })
    api.leave.updateAdmin.mockRejectedValueOnce(error)
    const update = { ...s.state, newStatus: LeaveStatuses.APPROVED }
    await s.onSubmit(event(update))
    expect(toast.add.mock.calls.at(-1)[0].color).toBe('error')
    api.leave.getById.mockResolvedValueOnce({ ...leave, isApproved: true })
    await s.onSubmit(event(update))
    expect(api.leave.updateAdmin).toHaveBeenCalledWith(update)
    expect(s.leaveStatus).toBe(LeaveStatuses.APPROVED)
})
test('I-UI: leave marked rejected takes precedence and displays the employee link', async () => {
    api.leave.getById.mockResolvedValueOnce({ ...leave, rejectedAt: '2026-02-01' })
    const s = await setup(Leave)
    expect(s.leaveStatus).toBe(LeaveStatuses.DISAPPROVED)
    expect(s.breadcrumbItems.some(x => x.to === '/dashboard/employees/' + id)).toBe(true)
})
test('I-UI: card key and employee link match the loaded card, breadcrumb uses registered cards route', async () => {
    const s = await setup(Card)
    expect(cell(s, 'key', s.card)).toBe('007')
    expect(cell(s, 'employee', s.card).props.to).toBe('/dashboard/employees/' + id)
    expect(s.breadcrumbItems.at(-1).to).toBe('/dashboard/cards/' + id)
})
const details = [
    [Card, 'card', 'deleteCard', 'deleteCard', { cardId: id }, 'cards'],
    [Department, 'department', 'deleteDepartment', 'delete', { departmentId: dep.id }, 'departments'],
    [Reader, 'cardReader', 'deleteReader', 'delete', { readerId: id }, 'readers'],
    [Employee, 'employee', 'deleteEmployee', 'delete', { id }, 'employees'],
    [Employment, 'employment', 'deleteEmploymentType', 'delete', { employmentId: id }, 'employment'],
    [Invite, 'auth', 'deleteInvite', 'removeInvite', { id }, 'invites'],
    [Adjustment, 'workdayAdjustment', 'deleteAdjustment', 'delete', { id }, 'workday-adjustments'],
]
for (const [component, service, action, method, params, path] of details) {
    test('I-UI: ' + action + ' keeps the page on rejection and returns to list on success', async () => {
        const s = await setup(component)
        const remove = api[service][method]
        remove.mockRejectedValueOnce(Error('conflict'))
        await s[action]()
        expect(report).toHaveBeenCalled()
        expect(router.push).not.toHaveBeenCalled()
        await s[action]()
        expect(remove).toHaveBeenLastCalledWith(params)
        expect(router.push).toHaveBeenCalledWith('/dashboard/' + path)
    })
}
