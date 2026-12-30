import { test, expect } from 'vitest'
import * as schema from '../../types/schemas/attendance'
const employeeId = 'c0d8dfce-338f-4989-b5c5-c7c34260aba2'

test('J: scan rejects blank keys, fractional and out-of-range timestamps and non-UUID readers', () => {
    const scan = { readerId: employeeId, cardKey: '007', dateTimeRead: 8640000000000000 }
    expect(schema.RegisterAttendanceSchema.parse(scan)).toEqual(scan)
    for (const patch of [{ cardKey: '' }, { readerId: 'n/a' }, { dateTimeRead: 8640000000000001 }, { dateTimeRead: 0 }, { dateTimeRead: 12.5 }]) {
        expect(schema.RegisterAttendanceSchema.safeParse({ ...scan, ...patch }).success).toBe(false)
    }
})

test('J: monthly filters coerce paging strings and keep month as two digits', () => {
    const body = { employeeId, year: '2026', month: '01', limit: '50', offset: '0' }
    const parse = schema.GetMonthlyAttendanceForEmployeeSchema
    expect(parse.parse(body)).toEqual({ ...body, limit: 50, offset: 0 })
    for (const patch of [{ month: '00' },{ month: '13' },{ month: '1' },{ year: '999' },{ limit: '49' },{ limit: '201' },{ offset: '-1' }]) {
        expect(parse.safeParse({ ...body, ...patch }).success).toBe(false)
    }
})

test('J: report period cannot contain extra digits or suffix after valid year and month', () => {
    const report = schema.GenerateMonthlyReportSchema
    expect(report.safeParse({ employeeId, year: '20260', month: '12x' }).success).toBe(false)
})
