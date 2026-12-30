// @vitest-environment jsdom
import { test, expect, vi, beforeEach, afterEach } from 'vitest'
import { createPinia, defineStore, setActivePinia } from 'pinia'
import { createApp, h, nextTick, reactive } from 'vue'
import { api, router, toast, setup } from '../fixtures/view.mjs'
import Admin from '../../layouts/admin.vue'
import Manager from '../../layouts/leavesManager.vue'
import Viewer from '../../layouts/leavesViewer.vue'
import Header from '../../components/TheHeader.vue'
import Toggle from '../../components/ColorToggle.vue'
import Chart from '../../components/dashboard/LineChart.vue'
import { Roles } from '../../constants/roles'

let store, mode, app
const display = (component) => {
    const root = document.createElement('main')
    app = createApp(component)
    // The fixture intercepts HTMLAnchorElement.click for downloads. Dispatch real DOM events on menu links.
    const control = {
        inheritAttrs: false,
        emits: ['click'],
        setup(_, { attrs, slots, emit }) {
            return () => h(attrs.to ? 'a' : 'button',
                { 'data-path': attrs.to, 'data-icon': attrs.icon, onClick: event => emit('click', event) },
                slots.default?.() ?? attrs.label)
        },
    }
    app.component('UButton', control)
    app.component('ULink', control)
    app.component('UContainer', (_, { slots }) => slots.default?.())
    app.component('ColorToggle', Toggle)
    app.mount(root)
    return { root, state: app._instance.setupState, paths: () => [...root.querySelectorAll('a')].map(a => a.dataset.path) }
}
beforeEach(async () => {
    vi.stubGlobal('defineStore', defineStore)
    setActivePinia(createPinia())
    const { useSessionStore } = await import('../../stores/session')
    vi.stubGlobal('useSessionStore', useSessionStore)
    store = useSessionStore()
    mode = reactive({ value: 'dark', preference: 'system' })
    vi.stubGlobal('useColorMode', () => mode)
    api.auth = { logout: vi.fn() }
    sessionStorage.clear()
})
afterEach(() => app?.unmount())

test('I-UI: header reacts to a guest, regular account and admin without remounting', async () => {
    const { paths, root } = display(Header)
    expect(paths()).toEqual(['/login'])
    store.session = { role: { name: Roles.USER } }
    await nextTick()
    expect(paths()).toEqual([])
    expect(root.textContent).toContain('Wyloguj')
    store.session.role.name = Roles.ADMIN
    await nextTick()
    expect(paths()).toEqual(['/dashboard'])
})
test('I-UI: header logout clears Pinia before reload, leaving browser session storage alone', async () => {
    store.session = { role: { name: Roles.USER } }
    const { state } = display(Header)
    await state.logout()
    expect(api.auth.logout).toHaveBeenCalledOnce()
    expect(store.session).toBeNull()
    expect(sessionStorage.getItem('session')).toBeNull()
})
test('I-UI: admin mobile navigation closes after each business route selection', async () => {
    store.session = { role: { name: Roles.ADMIN } }
    const { root, state, paths } = display(Admin)
    expect(paths()).toEqual(expect.arrayContaining(['/dashboard/readers','/dashboard/attendance/unregistered',
        '/dashboard/cards','/dashboard/invites','/dashboard/serial-operations','/dashboard/employees']))
    for (const link of root.querySelectorAll('nav a[data-path^="/dashboard"]')) {
        root.querySelector('header button').click()
        await nextTick()
        expect(root.querySelector('aside').classList.contains('-translate-x-full')).toBe(false)
        link.dispatchEvent(new MouseEvent('click', { bubbles: true }))
        await nextTick()
        expect(state.isSidebarOpen, link.dataset.path).toBe(false)
    }
    await state.logout()
    expect(store.isAuthenticated).toBe(false)
    expect(toast.add).toHaveBeenCalledWith(expect.objectContaining({ title: 'Wylogowano' }))
})
test('I-UI: manager menu grants approval and attendance, returning to admin only with admin role', async () => {
    store.session = { role: { name: Roles.LEAVES_MANAGER } }
    const { paths, root, state } = display(Manager)
    expect(paths()).toEqual(expect.arrayContaining(['/leaves/managment/attendance','/leaves/managment/add','/leaves/managment/requests']))
    expect(paths()).not.toContain('/dashboard')
    for (const link of root.querySelectorAll('nav a')) {
        root.querySelector('header button').click()
        await nextTick()
        expect(root.querySelector('aside').classList.contains('-translate-x-full')).toBe(false)
        link.dispatchEvent(new MouseEvent('click', { bubbles: true }))
        await nextTick()
        expect(state.isSidebarOpen, link.dataset.path).toBe(false)
    }
    store.session.role.name = Roles.ADMIN
    await nextTick()
    expect(paths()).toContain('/dashboard')
    api.auth.logout.mockRejectedValueOnce(new Error('offline'))
    await expect(state.logout()).rejects.toThrow('offline')
    expect(store.isAuthenticated).toBe(true)
    expect(toast.add).not.toHaveBeenCalled()
    await state.logout()
    expect(store.isAuthenticated).toBe(false)
})
test('I-UI: read-only leave menu never renders editing links and supports sign-out', async () => {
    store.session = { role: { name: Roles.LEAVES_VIEWER } }
    const { paths, root, state } = display(Viewer)
    expect(paths()).toEqual(['/leaves/view','/leaves/view/requests'])
    for (const link of root.querySelectorAll('nav a')) {
        root.querySelector('header button').click()
        await nextTick()
        expect(root.querySelector('aside').classList.contains('-translate-x-full')).toBe(false)
        link.dispatchEvent(new MouseEvent('click', { bubbles: true }))
        await nextTick()
        expect(state.isSidebarOpen, link.dataset.path).toBe(false)
    }
    await state.logout()
    expect(store.session).toBeNull()
})
test('I-UI: mode button requests opposite preference and reflects the system mode', async () => {
    const { root } = display(Toggle)
    const button = root.querySelector('button')
    expect(button.dataset.icon).toContain('sun')
    button.click()
    expect(mode.preference).toBe('light')
    mode.value = 'light'
    await nextTick()
    expect(button.dataset.icon).toContain('moon')
    button.click()
    expect(mode.preference).toBe('dark')
})
test('I-UI: chart opens the exact selected date including zero counts, ignores empty canvas', async () => {
    const labels = ['2026-02-28','2026-03-01']
    const s = await setup(Chart, { chartData: { labels, datasets: [{ data: [4,0] }] } })
    expect(s.lineChartData.labels).toEqual(labels)
    expect(s.lineChartData.datasets[0].data).toEqual([4,0])
    const dark = s.lineChartData.datasets[0].borderColor
    mode.value = 'light'
    expect(s.lineChartData.datasets[0].borderColor).not.toBe(dark)
    s.chartOptions.onClick(null, [])
    expect(router.push).not.toHaveBeenCalled()
    s.chartOptions.onClick(null, [{ index: 1 }])
    expect(router.push).toHaveBeenCalledWith({ name: 'dashboard-attendance-daily', query: { date: labels[1] } })
})
