import { readFileSync } from 'node:fs'

if (process.env.TEST_ISOLATED !== '1') throw Error('Run with a disposable test API. See test/README.md.')
export const data = JSON.parse(readFileSync('/tmp/vitest-session.json', 'utf8'))
