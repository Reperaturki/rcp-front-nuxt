// @vitest-environment jsdom
import { test, expect, vi, beforeEach } from 'vitest'
import { createPinia, defineStore, setActivePinia } from 'pinia'
import { FetchError } from 'ofetch'
import { api, router, route, toast, report, setup } from '../fixtures/view.mjs'
import Login from '../../components/TheLoginForm.vue'
import Forgot from '../../components/TheForgotPasswordForm.vue'
import Reset from '../../components/TheResetPasswordForm.vue'
import Invite from '../../components/AcceptInviteForm.vue'
import { Roles } from '../../constants/roles'
import { ROUTES } from '../../constants/routes'
const email = 'fixture@example.invalid'
const password = 'Synthetic!1'
const event = data => ({ data, preventDefault: vi.fn() })
const failed = (statusCode, retryAfterSeconds) => {
    const err = new FetchError('mock')
    Object.defineProperties(err, { statusCode: { value: statusCode }, response: { value: { _data: { retryAfterSeconds } } } })
    return err
}
let store
beforeEach(async () => {
    vi.stubGlobal('defineStore', defineStore)
    setActivePinia(createPinia())
    const { useSessionStore } = await import('../../stores/session')
    vi.stubGlobal('useSessionStore', useSessionStore)
    store = useSessionStore()
    route.query = { token: 'fixture-only' }
    api.auth = { login: vi.fn(), requestPasswordReset: vi.fn(), resetPassword: vi.fn(), acceptIntive: vi.fn() }
})
test('I-UI: role returned from login controls the landing route and Pinia state', async () => {
    const s = await setup(Login)
    const cases = [
        [Roles.ADMIN, ROUTES.DASHBOARD_PAGE], [Roles.LEAVES_REQUESTER, ROUTES.LEAVES_REQUEST_PAGE],
        [Roles.LEAVES_MANAGER, ROUTES.LEAVES_MANAGMENT_PAGE], [Roles.LEAVES_VIEWER, ROUTES.LEAVES_VIEW_PAGE],
        [Roles.USER, ROUTES.ROOT_PAGE],
    ]
    for (const [name, path] of cases) {
        api.auth.login.mockResolvedValueOnce({ user: { role: { name } } })
        await s.onSubmit(event({ email, password }))
        expect(store.isInRole(name)).toBe(true)
        expect(router.replace).toHaveBeenLastCalledWith(path)
    }
})
test('I-UI: unauthenticated and disconnected login do not navigate or leave busy state', async () => {
    const s = await setup(Login)
    expect(s.schema.safeParse({ email: 'bad', password }).success).toBe(false)
    for (const error of [failed(401), Error('offline')]) {
        api.auth.login.mockRejectedValueOnce(error)
        await s.onSubmit(event({ email, password }))
        expect(s.isLoading).toBe(false)
        expect(toast.add.mock.calls.at(-1)[0].color).toBe('error')
    }
    expect(store.isAuthenticated).toBe(false)
    expect(router.replace).not.toHaveBeenCalled()
})
test('I-UI: forgotten password shows retry duration, handles missing account and success', async () => {
    const s = await setup(Forgot)
    api.auth.requestPasswordReset.mockRejectedValueOnce(failed(429, 125)).mockRejectedValueOnce(failed(404))
    for (const message of [/2min 5s/, /nie istnieje/, /15 minut/]) {
        await s.onSubmit(event({ email }))
        expect(toast.add.mock.calls.at(-1)[0].description).toMatch(message)
        expect(s.isLoading).toBe(false)
    }
})
test('I-UI: reset handles invalid link and reused password then redirects only on success', async () => {
    const s = await setup(Reset)
    expect(s.state.token).toBe(route.query.token)
    const data = { ...s.state, newPassword: password, reNewPassword: password }
    api.auth.resetPassword.mockRejectedValueOnce(failed(400)).mockRejectedValueOnce(failed(403))
    for (const message of [/wygasł/, /5 ostatnich/]) {
        await s.onSubmit(event(data))
        expect(toast.add.mock.calls.at(-1)[0].description).toMatch(message)
        expect(router.push).not.toHaveBeenCalled()
    }
    await s.onSubmit(event(data))
    expect(api.auth.resetPassword).toHaveBeenLastCalledWith(data)
    expect(router.push).toHaveBeenCalledWith('/login')
})
test('I-UI: invitation passes data from link, preserves form after rejection, returns to login after acceptance', async () => {
    const s = await setup(Invite)
    expect(s.formState.token).toBe(route.query.token)
    const data = { ...s.formState, username: 'test', password, rePassword: password }
    api.auth.acceptIntive.mockRejectedValueOnce(failed(409))
    await s.onSubmit(event(data))
    expect(report).toHaveBeenCalledOnce()
    expect(router.push).not.toHaveBeenCalled()
    await s.onSubmit(event(data))
    expect(api.auth.acceptIntive).toHaveBeenCalledWith(data)
    expect(router.push).toHaveBeenCalledWith('/login')
})
