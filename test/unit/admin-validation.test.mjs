import { test, expect } from 'vitest'
import { CreateEmploymentTypeSchema } from '../../types/schemas/employment'
import { CreateCardReaderSchema, UpdateCardReaderSchema } from '../../types/schemas/cardReader'
const departmentId = '106d984c-ebd6-4473-8015-0d94b09c6c56'
const contract = { name: 'Pełny', workingHours: 8, breakTimeMinutes: 15 }

test('J: employment type cannot represent negative work and break minutes', () => {
    expect(CreateEmploymentTypeSchema.safeParse(contract).success).toBe(true)
    for (const bad of [{ workingHours: -1 }, { breakTimeMinutes: -5 }])
        expect.soft(CreateEmploymentTypeSchema.safeParse({ ...contract, ...bad }).success).toBe(false)
})

test('J: reader registration allows IPv4 and IPv6, rejects invalid address and unknown type', () => {
    const reader = { name: 'Lab', type: 'ENTRY', readerIp: '127.0.0.1', departmentId }
    for (const readerIp of ['127.0.0.1', '::1']) expect(CreateCardReaderSchema.safeParse({ ...reader, readerIp }).success).toBe(true)
    for (const invalid of [{ readerIp: '300.0.0.0' }, { type: 'X' }]) expect(CreateCardReaderSchema.safeParse({ ...reader, ...invalid }).success).toBe(false)
})

test('J: creating and editing a reader requires one department ID', () => {
    const reader = { readerId: 'c0d8dfce-338f-4989-b5c5-c7c34260aba2', name: 'Lab', type: 'ENTRY', readerIp: '127.0.0.1' }
    for (const schema of [CreateCardReaderSchema, UpdateCardReaderSchema]) {
        expect(schema.safeParse({ ...reader, departmentId }).success).toBe(true)
        for (const invalid of [undefined, null, 'invalid', [departmentId]])
            expect(schema.safeParse({ ...reader, departmentId: invalid }).success).toBe(false)
    }
})
