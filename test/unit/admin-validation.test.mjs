import { test, expect } from 'vitest'
import { CreateEmploymentTypeSchema } from '../../types/schemas/employment'
import { CreateAdjustmentSchema } from '../../types/schemas/workdayAdjustment'
import { CreateCardReaderSchema } from '../../types/schemas/cardReader'
const contract = { name: 'Pełny', workingHours: 8, breakTimeMinutes: 15 }
const adjustment = { date: '2026-02-13', type: 'EARLY_END', time: '13:00', reason: 'Lab' }

test('J: employment type cannot represent negative work and break minutes', () => {
    expect(CreateEmploymentTypeSchema.safeParse(contract).success).toBe(true)
    for (const bad of [{ workingHours: -1 }, { breakTimeMinutes: -5 }])
        expect.soft(CreateEmploymentTypeSchema.safeParse({ ...contract, ...bad }).success).toBe(false)
})

test('J: workday adjustment validates enumerated type and clock range', () => {
    expect(CreateAdjustmentSchema.safeParse(adjustment).success).toBe(true)
    for (const bad of [{ type: 'unexpected' }, { time: '26:90' }])
        expect.soft(CreateAdjustmentSchema.safeParse({ ...adjustment, ...bad }).success).toBe(false)
})

test('J: reader registration allows IPv4 and IPv6, rejects invalid address and unknown type', () => {
    const reader = { name: 'Lab', type: 'ENTRY' }
    for (const readerIp of ['127.0.0.1', '::1']) expect(CreateCardReaderSchema.safeParse({ ...reader, readerIp }).success).toBe(true)
    for (const invalid of [{ readerIp: '300.0.0.0' }, { type: 'X' }]) expect(CreateCardReaderSchema.safeParse({ ...reader, ...invalid }).success).toBe(false)
})
