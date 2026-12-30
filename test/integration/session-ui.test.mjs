import { test, expect, vi, beforeEach, afterEach } from 'vitest'
import { ref, computed, toValue } from 'vue'
import { setActivePinia, createPinia, defineStore } from 'pinia'
import { Roles } from '../../constants/roles'
import { ROUTES } from '../../constants/routes'
let store, guard, me, report
beforeEach(async () => {
  const pinia = createPinia()
  setActivePinia(pinia)
  me = vi.fn()
  report = vi.fn()
  const globals = {
    defineStore, ref, computed, toValue, useApi: () => ({ user: { me } }),
    useErrorHandler: () => ({ handleFetchErrorSSR: report }),
    useNuxtApp: () => ({ $pinia: pinia }), callOnce: async fn => fn(),
    navigateTo: target => target, defineNuxtRouteMiddleware: f => f,
  }
  for (const [k,v] of Object.entries(globals)) vi.stubGlobal(k, v)
  const { useSessionStore } = await import('../../stores/session')
  vi.stubGlobal('useSessionStore', useSessionStore)
  store = useSessionStore()
  guard = (await import('../../middleware/auth.global')).default
})
afterEach(() => vi.unstubAllGlobals())
function session(role) {
  me.mockResolvedValue({ data: ref(role ? { role: { name: role } } : null), error: ref(null) })
}
test('I-UI: restore role, accept multiple roles, clear all on expiry', async () => {
  session(Roles.LEAVES_MANAGER)
  await store.fetchSession()
  expect(store.isInRole([Roles.ADMIN, Roles.LEAVES_MANAGER])).toBe(true)
  expect(store.isInRole(Roles.ADMIN)).toBe(false)
  me.mockResolvedValue({ error: ref({ statusCode: 401 }) })
  await store.fetchSession()
  expect(store.isAuthenticated).toBe(false)
  expect(store.isInRole(Roles.LEAVES_MANAGER)).toBe(false)
  expect(report).not.toHaveBeenCalled()
})
test('I-UI: profile transport failure reaches SSR error handler', async () => {
  me.mockResolvedValue({ error: ref({ statusCode: 502 }) })
  await store.fetchSession()
  expect(report).toHaveBeenCalledOnce()
  expect(store.isAuthenticated).toBe(false)
})
test('I-UI: authenticated landing pages match the four business roles', async () => {
  for (const [role, destination] of [[Roles.ADMIN, '/dashboard'], [Roles.LEAVES_MANAGER, '/leaves/managment'], [Roles.LEAVES_REQUESTER, '/leaves/request'], [Roles.LEAVES_VIEWER, '/leaves/view']]) {
    session(role)
    expect(await guard({ path: '/login', meta: { accessibleAfterLogin: false } })).toBe(destination)
  }
})
test('I-UI: ordinary users cannot open management, view or dashboard pages', async () => {
  session(Roles.USER)
  for (const path of ['/dashboard/cards', '/leaves/managment/add', '/leaves/view', '/leaves/request'])
    expect(await guard({ path, meta: {} })).toBe(ROUTES.ROOT_PAGE)
})
test('I-UI: manager can request leave but cannot open admin dashboard', async () => {
  session(Roles.LEAVES_MANAGER)
  expect(await guard({ path: '/leaves/request', meta: {} })).toBeUndefined()
  expect(await guard({ path: '/dashboard', meta: {} })).toBe('/')
})
