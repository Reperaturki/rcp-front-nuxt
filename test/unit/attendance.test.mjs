import { test } from 'vitest';
import assert from 'node:assert/strict';
import { attendanceTimestamp } from '../../utils/attendanceTimestamp.ts';
import { RestartCardReaderSchema } from '../../types/schemas/cardReader.ts';

test('Czas odbicia w Warszawie zimą i latem', () => {
  assert.equal(attendanceTimestamp('2026-01-01', '00:01'), Date.parse('2025-12-31T23:01Z'));
  assert.equal(attendanceTimestamp('2026-07-01', '00:01'), Date.parse('2026-06-30T22:01Z'));
});

test('Odrzuca nieistniejące daty i niejednoznaczne godziny', () => {
  for (const date of ['2026-02-29', '2026-03-29', '2026-10-25']) {
    assert.equal(attendanceTimestamp(date, '02:30'), null);
  }
  assert.equal(attendanceTimestamp('2026-01-01', '24:01'), null);
});

test('Walidacja IPv4 i IPv6 czytnika', () => {
  for (const readerIp of ['192.0.2.1', '2001:db8::1']) {
    assert.ok(RestartCardReaderSchema.safeParse({ readerIp }).success);
  }
  assert.equal(RestartCardReaderSchema.safeParse({ readerIp: 'localhost' }).success, false);
});
