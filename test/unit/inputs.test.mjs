import { test, expect, vi, beforeEach, afterEach } from 'vitest'
import { ref, computed, toValue } from 'vue'
import { useFilterArray } from '../../composables/useFilterArray'
import { useDateTimeInput } from '../../composables/useDateTimeInput'
import ErrorHandler from '../../errorHandler/ErrorHandler'

beforeEach(() => {
  for (const [k,v] of Object.entries({ ref, computed, toValue })) vi.stubGlobal(k, v)
})
afterEach(() => vi.unstubAllGlobals())

test('J: nested employee matching keeps field priority without duplicates', () => {
  const { filterArrayOrdered } = useFilterArray()
  const source = ref([{ employee: { first: 'Ewa', last: 'Adamska' } }, { employee: { first: 'Ada', last: 'Adamska' } }, { employee: null }])
  const result = ref([])
  const query = ref(' AD ')
  filterArrayOrdered(source, result, ['employee.first', 'employee.last'], query)
  expect(result.value.map(x => x.employee.first)).toEqual(['Ada', 'Ewa'])
  query.value = '  '
  filterArrayOrdered(source, result, ['employee.first'], query)
  expect(result.value).toEqual(source.value)
})

test('J: date input inserts separators, caps digits and handles deletion', () => {
  const date = ref('')
  const form = useDateTimeInput(date)
  for (const [raw, wanted] of [['2026', '2026-'], ['202602', '2026-02-'], ['2026-02x18x9', '2026-02-18']]) {
    form.onDateInput({ target: { value: raw } })
    expect(date.value).toBe(wanted)
  }
  form.onKeyDown({ key: 'Backspace' })
  form.onDateInput({ target: { value: '2026-02' } })
  expect(date.value).toBe('202602')
  form.onTimeInput({ target: { value: '1234' } })
  expect(date.value).toBe('202602')
})

test('J: short time input preserves leading zeros and HH:mm precision on paste', () => {
  const time = ref('')
  const form = useDateTimeInput(ref(''), time)
  form.onKeyDown({ key: '0' })
  form.onTimeInput({ target: { value: '0730' } })
  expect(time.value).toBe('07:30')
  form.onTimeInput({ target: { value: '07:30:18' } })
  expect(time.value).toBe('07:30')
})

test('J: loss and restoration of connectivity control notifications', () => {
  const toastManager = { noInternetConnectionError: vi.fn(), clearError: vi.fn(), error: vi.fn() }
  const handler = new ErrorHandler({ toastManager })
  handler.goOffline('offline')
  handler.handleError(Error('server'))
  handler.handleFetchErrorSSR(Error('fetch'))
  expect(toastManager.noInternetConnectionError).toHaveBeenCalledTimes(3)
  expect(toastManager.error).not.toHaveBeenCalled()
  handler.goOnline()
  handler.handleError(null)
  handler.handleError(Error('timeout'), 'Login')
  expect(toastManager.error).toHaveBeenCalledWith('Login:\ntimeout')
  handler.handleFetchErrorSSR(Error('background'), 'Alert', true)
  expect(toastManager.error).toHaveBeenCalledOnce()
  handler.clearError()
  expect(toastManager.clearError).toHaveBeenCalledTimes(2)
})
