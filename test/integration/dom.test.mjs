// @vitest-environment jsdom
import { test, expect, vi, beforeEach, afterEach } from 'vitest'
import { createApp, h, nextTick } from 'vue'
import { api, route, report, toast, links, download, settle, setup, cell } from '../fixtures/view.mjs'
import Attendance from '../../pages/dashboard/attendance/index.vue'
import ManagerAttendance from '../../pages/leaves/managment/attendance/index.vue'
import Employee from '../../pages/dashboard/employees/[employee].vue'
import Department from '../../pages/dashboard/departments/[department].vue'
import Reader from '../../pages/dashboard/readers/[reader].vue'
import Employment from '../../pages/dashboard/employment/[employment].vue'
import Leave from '../../pages/dashboard/leaves/[leave].vue'
import Adjustment from '../../pages/dashboard/workday-adjustments/[adjustment].vue'
import Requests from '../../pages/leaves/managment/requests/index.vue'
import View from '../../pages/leaves/view/requests/index.vue'
import { LeaveTypes, LeaveTypesLabels } from '../../constants/leaveTypes'

const id = 'c0d8dfce-338f-4989-b5c5-c7c34260aba2'
const dep = { id: '106d984c-ebd6-4473-8015-0d94b09c6c56', name: 'Kadry', user: { id: 'owner' } }
const dates = { createdAt: '2026-03-01T10:00:00Z', updatedAt: '2026-03-02T10:00:00Z' }
const person = { ...dates, id, firstName: 'Ada', middleName: null, lastName: 'Nowak', department: dep }
const span = { startDate: '2026-04-03', endDate: '2026-04-06' }
const vacation = { ...span, ...dates, employee: person, type: LeaveTypes.VACATION, rejectedAt: null, isApproved: false }
const leaves = [{ ...vacation, id: 'requested' }, { ...vacation, id: 'approved', isApproved: true }, { ...vacation, id: 'declined', rejectedAt: dates.updatedAt }]
const job = { id: 'type', name: 'Pełny', workingHours: 8, breakTimeMinutes: 15, ...dates }
let app
function renderCell(factory) {
    const root = document.createElement('main')
    const wrapper = createApp({ render: factory })
    for (const tag of ['NuxtLink','UBadge','UButton']) wrapper.component(tag, { render() { return this.$slots.default?.() } })
    wrapper.mount(root)
    const result = root.textContent
    wrapper.unmount()
    return result
}
// Nuxt UI doubles preserve slots, DOM events, labels, disabled state and v-model.
async function mount(component) {
    const root = document.createElement('main')
    app = createApp(component)
    app.config.globalProperties.formatDate = globalThis.formatDate
    const errors = []
    app.config.errorHandler = err => errors.push(err)
    const control = {
        inheritAttrs: false, emits: ['click'],
        setup(_, { attrs, slots, emit }) {
            return () => h(attrs.to ? 'a' : 'button',
                { 'data-route': attrs.to, disabled: attrs.disabled, onClick: e => emit('click', e) },
                slots.default?.() ?? attrs.label)
        },
    }
    const group = {
        inheritAttrs: false,
        setup(_, { attrs, slots }) {
            return () => h('section', { 'data-name': attrs.name }, [slots.header?.(), slots.default?.(), slots.footer?.()])
        },
    }
    const field = {
        inheritAttrs: false, emits: ['update:modelValue'],
        setup(_, { attrs, emit }) {
            return () => h('input', { value: attrs.modelValue ?? attrs['model-value'], disabled: attrs.disabled,
                onInput: event => emit('update:modelValue', event.target.value) })
        },
    }
    for (const name of ['UCard','UModal','UForm','UFormField','UBreadcrumb','UBadge','UPopover','UCalendar','UIcon']) app.component(name, group)
    for (const name of ['UInput','USelect','USelectMenu','UTextarea']) app.component(name, field)
    for (const name of ['UButton','NuxtLink']) app.component(name, control)
    app.mount(root)
    await settle()
    if (errors.length) throw errors[0]
    const buttons = () => [...root.querySelectorAll('button')]
    return {
        root, buttons, state: app._instance.setupState,
        field: name => root.querySelector('[data-name="' + name + '"] input'),
        values: () => [...root.querySelectorAll('input')].map(e => e.value),
        paths: () => [...root.querySelectorAll('a')].map(a => a.dataset.route),
    }
}
const load = value => vi.fn(async () => structuredClone(value))
beforeEach(() => {
    route.params = { employee: id, reader: id, department: dep.id, leave: id, employment: id, adjustment: id }
    api.employee = { getOne: load({ ...person, cards: [{ id: 'card', key: '007' }], leaves,
        employmentRecords: [{ id: 'rec', ...span, employmentType: job }],
        preferredWorkingHours: [{ ...span, id: 'pref', startTime: '07:30' }],
    }) }
    api.department = { getAllDepartments: load({ departments: [dep] }), getDepartmentDetails: load({ ...dep, ...dates }), delete: vi.fn() }
    api.user = { getUserByRole: load({ users: [{ id: 'owner', email: 'lab@example.invalid', department: dep }] }) }
    api.employment = { getTypeById: load(job), unassignFromEmployee: vi.fn() }
    api.cardReader = { getById: load({ id, name: 'Brama', readerIp: '127.0.0.1', type: 'ENTRY', ...dates }), restart: vi.fn() }
    api.workdayAdjustment = { getById: load({ id, reason: 'Wolne', type: 'EARLY_END', date: span.startDate, time: '13:10', ...dates }) }
    api.leave = { getById: load({ ...vacation, id }), getAllForMonth: load({ leaves }), approve: vi.fn(), disapprove: vi.fn() }
})
afterEach(() => { app?.unmount(); app = null })

test('I-UI: personnel card links to actual relation IDs and distinguishes all three leave outcomes', async () => {
    const { paths, root, buttons } = await mount(Employee)
    expect(paths()).toEqual(expect.arrayContaining(['/dashboard/cards/card', '/dashboard/leaves/approved',
        '/dashboard/employment/type', '/dashboard/cards/assign?employeeId=' + id,
        '/dashboard/leaves/add?employeeId=' + id, '/dashboard/employment/set-working-hours?employeeId=' + id]))
    for (const label of ['Ada Nowak','007','07:30','Odrzucony','Niezatwierdzony','Zatwierdzony']) expect(root.textContent).toContain(label)
    buttons().find(b => b.textContent === 'Usuń etat').click()
    await settle()
    expect(api.employment.unassignFromEmployee).toHaveBeenCalledWith(expect.objectContaining({ employeeId: id }))
})
test('I-UI: employee edit toggles write protection and cancel reverts surname without persistence', async () => {
    const { field, state, buttons } = await mount(Employee)
    expect(field('lastName').disabled).toBe(true)
    state.editable = true
    await nextTick()
    field('lastName').value = 'Test'
    field('lastName').dispatchEvent(new Event('input'))
    expect(state.updateEmployeeState.lastName).toBe('Test')
    buttons().find(b => b.textContent === 'Anuluj').click()
    await nextTick()
    expect(field('lastName').disabled).toBe(true)
    expect(field('lastName').value).toBe('Nowak')
})
test('I-UI: department delete confirmation names the department, not a different entity', async () => {
    const { field, buttons } = await mount(Department)
    expect(field('name').value).toBe(dep.name)
    expect(buttons().filter(b => b.textContent.startsWith('Usuń')).map(b => b.textContent)).toEqual(['Usuń oddział', 'Usuń oddział'])
})
test('I-UI: missing reader IP disables both restart controls, independent of edit state', async () => {
    api.cardReader.getById.mockResolvedValueOnce({ id, name: 'Brama', readerIp: null, type: 'EXIT', ...dates })
    const { field, buttons, state } = await mount(Reader)
    expect(field('name').value).toBe('Brama')
    state.editable = true
    await nextTick()
    expect(buttons().filter(b => b.textContent.includes('Zrestartuj')).map(b => b.disabled)).toEqual([true, true])
    expect(field('readerIp').disabled).toBe(false)
})
test('I-UI: contract preview uses hours for working time and minutes for breaks', async () => {
    const { values } = await mount(Employment)
    expect(values()).toEqual(expect.arrayContaining(['8h', '15min']))
})
test('I-UI: time adjustment shows original reason and clock time', async () => {
    const { values } = await mount(Adjustment)
    expect(values()).toEqual(expect.arrayContaining(['13:10', 'Wolne']))
})
test('I-UI: leave editor displays correct employee and the exact start and end dates', async () => {
    const { values } = await mount(Leave)
    expect(values()).toEqual(expect.arrayContaining(['Ada Nowak', span.startDate, span.endDate]))
})

for (const [label, component] of [['manager', Requests], ['viewer', View]]) {
    test('I-UI: ' + label + ' request table binds dates, employee, leave type and statuses to the same row', async () => {
        const s = await setup(component)
        const entry = leaves[0]
        expect(renderCell(() => cell(s, 'employee', entry))).toBe('Ada Nowak')
        expect(cell(s, 'startDate', entry).children).toContain('03.04.2026')
        expect(cell(s, 'endDate', entry).children).toContain('06.04.2026')
        expect(renderCell(() => cell(s, 'createdAt', entry))).toContain('11:00')
        expect(cell(s, 'type', entry).children).toBe(LeaveTypesLabels[entry.type])
        expect(cell(s, 'type', { ...entry, type: 'MISSING' }).children).toContain('Nieznany')
        expect(leaves.map(item => cell(s, 'isApproved', item).children.default())).toEqual(['Niezatwierdzony','Zatwierdzony','Odrzucony'])
    })
}
test('I-UI: action column limits decisions to pending leaves and printing to approved leaves', async () => {
    const s = await setup(Requests)
    const pending = cell(s,'actions',leaves[0])
    expect(pending.children).toHaveLength(2)
    await pending.children[0].props.onClick()
    await pending.children[1].props.onClick()
    for (const fn of [api.leave.approve, api.leave.disapprove]) expect(fn).toHaveBeenCalledWith({ leaveId: 'requested' })
    const approved = cell(s,'actions',leaves[1])
    expect(approved.children).toHaveLength(1)
    await approved.children[0].props.onClick()
    expect(links).toEqual(['Wniosek_Urlopowy_approved.docx'])
    expect(cell(s,'actions',leaves[2]).children).toContain('Brak dostępnych akcji')
})
test('I-UI: failed document responses and rejected requests never trigger a download', async () => {
    const s = await setup(Requests)
    download.mockResolvedValueOnce({ ok: false, statusText: 'Denied' })
    await s.downloadLeaveRequestDOC('declined')
    expect(toast.add).toHaveBeenCalledWith(expect.objectContaining({ color: 'error', description: 'Denied' }))
    download.mockRejectedValueOnce(new Error('offline'))
    await s.downloadLeaveRequestDOC('approved')
    expect(report).toHaveBeenCalledOnce()
    expect(links).toEqual([])
})
test('I-UI: month load error does not present previous leave rows as the new month', async () => {
    const s = await setup(Requests)
    expect(s.filteredLeaves.length).toBe(3)
    api.leave.getAllForMonth.mockRejectedValueOnce(new Error('timeout'))
    await s.setNewDate(7)
    expect(report).toHaveBeenCalledOnce()
    expect(s.isLoading).toBe(false)
    expect(s.filteredLeaves).toHaveLength(0)
})
for (const [label, component] of [['admin', Attendance], ['manager', ManagerAttendance]]) {
    test('I-UI: ' + label + ' attendance headers sort both ways and clear the active sort', async () => {
        api.employee.getAll = load({ employees: [person] })
        const s = await setup(component)
        const column = { getIsSorted: vi.fn(), clearSorting: vi.fn(), toggleSorting: vi.fn() }
        for (const key of ['date', 'card', 'reader', 'action', 'id']) {
            const header = s.columns.find(x => x.accessorKey === key).header
            column.getIsSorted.mockReturnValue(false)
            const options = header({ column }).props.items
            expect(options.map(x => x.checked)).toEqual([false,false])
            for (const [pos, order] of ['asc','desc'].entries()) {
                options[pos].onSelect()
                expect(column.toggleSorting).toHaveBeenLastCalledWith(pos === 1)
                column.getIsSorted.mockReturnValue(order)
                const current = header({ column }).props.items[pos]
                expect(current.checked).toBe(true)
                current.onSelect()
            }
        }
        expect(column.clearSorting).toHaveBeenCalledTimes(10)
    })
    test('I-UI: ' + label + ' attendance uses local time and links to unabridged IDs', async () => {
        api.employee.getAll = load({ employees: [person] })
        const s = await setup(component)
        const row = { id, card: id, date: '2026-03-29T01:30:00Z', reader: { id: 'r', name: 'Portiernia' }, action: 'Wejście' }
        expect(cell(s, 'id', row).children).toContain('#c0d8dfc...')
        expect(cell(s, 'date', row)).toContain('03:30')
        expect(cell(s, 'action', row)).toBe('Wejście')
        expect(cell(s, 'card', row).props.to).toBe('/dashboard/cards/' + id)
        expect(renderCell(() => cell(s, 'card', row))).toBe('#c0d8dfc...')
        expect(cell(s, 'reader', row).props.to).toBe('/dashboard/readers/r')
        expect(renderCell(() => cell(s, 'reader', row))).toBe('Portiernia')
    })
}
