// Host-side launcher. Only built-in Node modules are needed on Windows.
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const role = 'ui'
const sibling = 'rcp-back-node'
const [mode = 'local', ...filters] = process.argv.slice(2)
const paired = ['pair', 'e2e', 'all'].includes(mode)
const other = resolve(root, process.env[role === 'api' ? 'TEST_FRONTEND_DIR' : 'TEST_BACKEND_DIR'] || '../' + sibling)
const backend = role === 'api' ? root : other
const frontend = role === 'ui' ? root : other
const env = { ...process.env, COMPOSE_DISABLE_ENV_FILE: '1', VITEST_UI_ROOT: frontend }
for (const key of ['COMPOSE_FILE', 'COMPOSE_PROFILES', 'COMPOSE_PROJECT_NAME', 'COMPOSE_ENV_FILES']) delete env[key]

let active
let interrupted = false
for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => {
        interrupted = true
        active?.kill()
    })
}

function docker(args) {
    return new Promise((ok, fail) => {
        active = spawn('docker', args, { stdio: 'inherit', cwd: root, env, shell: false })
        active.on('error', fail)
        active.on('close', code => {
            active = undefined
            ok(code ?? 1)
        })
    })
}

async function stage(service, suite) {
    const id = 'vitest-' + randomUUID()
    const network = suite === 'pair' || suite === 'e2e'
    env.VITEST_UI_TARGET = suite === 'e2e' ? 'chromium' : 'suite'
    const files = []
    if (service === 'api' || network) files.push(join(backend, 'compose.test.yaml'))
    if (service === 'api' && suite === 'unit') files.push(join(backend, 'test/docker/unit.yaml'))
    if (service === 'ui') files.push(join(frontend, 'compose.test.yaml'))
    if (network) files.push(join(frontend, 'test/docker/paired.yaml'))
    const compose = (...args) => docker(['compose', '--progress', 'quiet', '-p', id, ...files.flatMap(f => ['-f', f]), ...args])
    const coverage = suite === 'coverage'
    const name = id + '-tests'
    console.log('\n[' + service + ' / ' + suite + '] ' + id + ' — building test image')
    try {
        if (await compose('build', ...(network ? ['api', 'ui'] : [service])) || interrupted) return 1
        if (network || (service === 'api' && suite !== 'unit')) {
            if (await compose('up', '-d', '--no-build', '--wait', '--wait-timeout', '120', ...(network ? ['api'] : ['db', 'redis']))) {
                await compose('logs', '--tail', '30')
                return 1
            }
        }
        if (interrupted) return 1
        console.log('Running ' + service + ' / ' + suite + ' with Vitest')
        const options = coverage ? ['--name', name] : ['--rm']
        const code = await compose('run', '-T', '--no-deps', ...options, service, suite, ...filters)
        if (coverage && !interrupted) {
            const dest = join(root, 'coverage')
            mkdirSync(dest, { recursive: true })
            if (await docker(['cp', name + ':/app/coverage/coverage-final.json', dest])) return 1
            console.log('V8: ' + join(dest, 'coverage-final.json'))
        }
        return code
    } finally {
        if (coverage) await docker(['rm', '-f', name])
        if (await compose('down', '--volumes', '--remove-orphans', '--rmi', 'local')) {
            throw Error('Could not clean up Compose project ' + id)
        }
    }
}

async function run() {
    if (!['local', 'unit', 'integration', 'coverage', 'all', 'pair', 'e2e'].includes(mode)) throw Error('Unknown test mode')
    if (mode === 'all' && filters.length) throw Error('Run a single suite to pass Vitest filters')
    if (paired && (!existsSync(join(other, 'compose.test.yaml')) ||
        JSON.parse(readFileSync(join(other, 'package.json'), 'utf8')).name !== 'rcp')) {
        throw Error('Missing matching checkout: ' + other + '. Set ' + (role === 'api' ? 'TEST_FRONTEND_DIR' : 'TEST_BACKEND_DIR') + ' or clone ' + sibling + ' next to this project.')
    }
    const stages = mode === 'all'
        ? [['api', 'local'], ['ui', 'local'], ['ui', 'pair'], ['ui', 'e2e']]
        : [[paired ? 'ui' : role, mode]]
    const results = []
    for (const [service, suite] of stages) {
        if (interrupted) break
        const code = await stage(service, suite)
        results.push({ service, suite, code })
    }
    console.table(results)
    process.exitCode = interrupted ? 130 : Number(results.some(result => result.code !== 0))
}

run().catch(error => {
    console.error(error.message)
    process.exitCode = 1
})
