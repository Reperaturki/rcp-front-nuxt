import { vi, beforeEach, afterEach } from 'vitest'
import * as vue from 'vue'
import { useFilterArray } from '../../composables/useFilterArray'
import { useDateTimeInput } from '../../composables/useDateTimeInput'
import { attendanceTimestamp } from '../../utils/attendanceTimestamp'
import { formatDate } from '../../utils/formatDate'
import { truncateText } from '../../utils/truncateText'

export let api, router, route, toast, report, download, links, revoke
const apps = []
export const settle = async () => {
    await vue.nextTick()
    await new Promise(resolve => setTimeout(resolve, 0))
    await vue.nextTick()
}
// Execute setup, watchers and lifecycle with real Vue. Browser rendering is checked separately.
export async function setup(component, props = {}) {
    const app = vue.createApp({ ...component, render: () => null }, props)
    app.config.warnHandler = () => {}
    app.component('UBadge', { render: () => null })
    app.component('NuxtLink', { render: () => null })
    app.mount(document.createElement('main'))
    apps.push(app)
    await settle()
    return app._instance.setupState
}
export const cell = (state, key, values) => {
    const column = state.columns.find(x => x.header === key || x.id === key || x.accessorKey === key)
    return column.cell({ getValue: () => values[column.accessorKey], row: { original: values, getValue: name => values[name] } })
}
beforeEach(() => {
    api = {}
    router = { push: vi.fn(), back: vi.fn(), replace: vi.fn() }
    route = { query: {}, params: {}, path: '/dashboard' }
    toast = { add: vi.fn(), remove: vi.fn() }
    report = vi.fn()
    links = []
    download = vi.fn(async () => ({ ok: true, blob: async () => new Blob(['fixture']) }))
    revoke = vi.fn()
    Object.assign(window.URL, { createObjectURL: () => 'blob:test', revokeObjectURL: revoke })
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function () { links.push(this.download) })
    localStorage.clear()
    const globals = {
        ref: vue.ref, reactive: vue.reactive, shallowRef: vue.shallowRef, computed: vue.computed, watch: vue.watch,
        onMounted: vue.onMounted, onUnmounted: vue.onUnmounted, watchEffect: vue.watchEffect, nextTick: vue.nextTick,
        h: vue.h, resolveComponent: vue.resolveComponent, useDateTimeInput, useFilterArray, formatDate, truncateText, attendanceTimestamp,
        useApi: () => api, useRouter: () => router, useRoute: () => route, useToast: () => toast,
        navigateTo: router.push, useRuntimeConfig: () => ({ public: { apiBase: '/api/' } }),
        definePageMeta: vi.fn(), useFetchErrorHandler: report, fetch: download,
        useSelfClosingToast: () => ({ dismiss: vi.fn() }), useErrorHandler: () => ({ clearError: vi.fn() }),
    }
    for (const [k,v] of Object.entries(globals)) vi.stubGlobal(k, v)
})
afterEach(() => {
    while (apps.length) apps.pop().unmount()
    vi.useRealTimers()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
})
