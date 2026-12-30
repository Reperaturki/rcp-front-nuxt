// @vitest-environment jsdom
import { beforeEach, test, vi, expect } from 'vitest'
import { api, report, toast, settle, setup } from '../fixtures/view.mjs'
import Bulk from '../../components/dashboard/employees/BulkAttendanceForm.vue'
import Request from '../../components/leaves/request/RequestLeaveForm.vue'
import { LeaveTypes } from '../../constants/leaveTypes'

const person = { id: '817cd13e-9efb-4ee9-a2e4-8e3c2a6094bb', firstName: 'Ada', lastName: 'Nowak' }
const people = { employees: [person], count: 1 }
const preview = { previewId: 'p'.repeat(64), added: 0, moved: 0, rows: [{ skipped: true }] }
const department = { id: 'ec6636dd-8b5a-45d7-88c7-cbd6df891003' }
beforeEach(() => {
    vi.stubGlobal('useSessionStore', () => ({ session: { department } }))
    api.employee = { getAll: vi.fn().mockResolvedValue(people), getByDepartment: vi.fn().mockResolvedValue(people) }
    api.attendance = { getEmptyDays: vi.fn().mockResolvedValue({}), bulkFill: vi.fn().mockResolvedValue(preview) }
    api.leave = { request: vi.fn() }
})
async function bulk() {
    const s = await setup(Bulk, { month: new Date(2026, 1, 15) })
    await s.start()
    await settle()
    s.selectFiltered()
    return s
}
test('I-UI: brak zmian automatycznie pokazuje pominięte wiersze z podglądu', async () => {
    const s = await bulk()
    await s.submit()
    expect(s.open).toBe(true)
    expect(s.showSkipped).toBe(true)
    expect(s.rows).toEqual(preview.rows)
    expect(api.attendance.bulkFill.mock.calls[0][0].previewId).toBeUndefined()
})
test('I-UI: odświeżenie formularza usuwa podgląd, ręczny czas i stare filtry', async () => {
    const s = await bulk()
    s.extendExit = true
    s.custom = true
    s.hours = 4
    s.search = 'Nowak'
    await s.submit()
    expect(s.preview).toBeDefined()
    s.open = false
    await settle()
    await s.start()
    expect(s.preview).toBeUndefined()
    expect([s.search, s.hours, s.extendExit, s.custom]).toEqual(['', 8, false, false])
    expect(s.selected).toEqual([])
})
test('I-UI: awaria kolejnej strony pracowników nie udostępnia niepełnej listy do zapisu', async () => {
    api.employee.getAll.mockResolvedValueOnce({ ...people, count: 2 }).mockRejectedValueOnce(Error('page 2'))
    const s = await bulk()
    expect(report).toHaveBeenCalledOnce()
    expect(s.open).toBe(false)
    expect(s.busy).toBe(false)
    expect(api.attendance.bulkFill).not.toHaveBeenCalled()
})
test('I-UI: błąd zliczania pustych dni ustępuje po zmianie zakresu', async () => {
    api.attendance.getEmptyDays.mockRejectedValueOnce(Error('offline')).mockResolvedValueOnce({ [person.id]: 3 })
    const s = await bulk()
    expect(s.checkFailed).toBe(true)
    expect(s.checkingDays).toBe(false)
    s.dates = { start: '2026-02-02', end: '2026-02-08' }
    await settle()
    expect(s.checkFailed).toBe(false)
    expect(s.emptyDays[person.id]).toBe(3)
})
test('I-UI: przedział jednego roku i próg pełnej doby mają odrębne granice', async () => {
    const s = await bulk()
    s.dates = { start: '2025-01-01', end: '2026-01-01' }
    s.custom = true
    s.hours = 23 + 59 / 60
    expect(s.invalid).toBe(false)
    s.hours = 23.999
    expect(s.minutes).toBe(1440)
    await s.submit()
    expect(api.attendance.bulkFill).not.toHaveBeenCalled()
    s.hours = 1
    s.dates = { start: '2025-01-01', end: '2026-01-02' }
    expect(s.invalid).toBe(true)
})
test('I-UI: nieudana próba podglądu nie przechodzi w zatwierdzenie', async () => {
    api.attendance.bulkFill.mockRejectedValueOnce(Error('timeout'))
    const s = await bulk()
    await s.submit()
    expect(s.preview).toBeUndefined()
    expect(s.open).toBe(true)
    expect(s.busy).toBe(false)
    await s.submit()
    expect(api.attendance.bulkFill.mock.calls.map(([payload]) => payload.previewId)).toEqual([undefined, undefined])
    expect(s.preview.previewId).toBe(preview.previewId)
})
test('I-UI: zmiana wyboru po podglądzie nie może wysłać starego potwierdzenia', async () => {
    const s = await bulk()
    await s.submit()
    s.selected = ['other']
    await settle()
    await s.submit()
    const calls = api.attendance.bulkFill.mock.calls.map(([x]) => x)
    expect(calls.some(x => x.employeeIds.includes('other') && x.previewId === preview.previewId)).toBe(false)
})
test('I-UI: brak pracowników po błędzie odczytu działu nie wysyła urlopu', async () => {
    api.employee.getByDepartment.mockRejectedValueOnce(Error('offline'))
    const s = await setup(Request)
    expect(s.employees).toEqual([])
    expect(report).toHaveBeenCalledOnce()
    expect(api.leave.request).not.toHaveBeenCalled()
})
test('I-UI: odwrócone daty urlopu zatrzymują formularz przed żądaniem', async () => {
    const s = await setup(Request)
    s.state.employeeId = person.id
    s.selectedDates = { start: new Date(2026, 3, 10), end: new Date(2026, 3, 9) }
    await s.onSubmit({ data: s.state, preventDefault: vi.fn() })
    expect(api.leave.request).not.toHaveBeenCalled()
    expect(toast.add).toHaveBeenCalledWith(expect.objectContaining({ color: 'error' }))
})
test('I-UI: wysłanie urlopu przez zmianę czasu zachowuje daty i powód, awaria nie czyści danych', async () => {
    api.leave.request.mockRejectedValueOnce(Error('offline'))
    const s = await setup(Request)
    Object.assign(s.state, { employeeId: person.id, type: LeaveTypes.BEREAVEMENT, reason: 'Powód testowy' })
    s.selectedDates = { start: new Date(2026, 2, 28), end: new Date(2026, 2, 30) }
    await s.onSubmit({ data: s.state, preventDefault: vi.fn() })
    expect(api.leave.request).toHaveBeenCalledWith(expect.objectContaining({
        employeeId: person.id, startDate: '2026-03-28', endDate: '2026-03-30', reason: 'Powód testowy',
    }))
    expect(s.state.employeeId).toBe(person.id)
    expect(s.isSent).toBe(false)
})
