import { once } from 'node:events'
import { spawn } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'

const [mode, ...filters] = process.argv.slice(2)
const servers = []
async function start(file, port, env = {}) {
    const child = spawn(process.execPath, [file], {
        env: { ...process.env, ...env },
        stdio: 'inherit',
    })
    servers.push(child)
    for (let i = 0; i < 80; i++) {
        if (child.exitCode !== null || child.signalCode) throw Error(file + ' exited during startup')
        try {
            const response = await fetch('http://127.0.0.1:' + port + '/login', {
                redirect: 'manual', signal: AbortSignal.timeout(2000),
            })
            await response.body?.cancel()
            if (response.status < 500) return
        } catch { /* Listener not ready yet */ }
        await delay(250)
    }
    throw Error(file + ' did not respond')
}

try {
    const args = ['run']
    if (mode === 'e2e') {
        await start('.output/server/index.mjs', 3020, {
            NUXT_PUBLIC_API_BASE: 'http://127.0.0.1:5000/api/', PORT: '3020', HOST: '127.0.0.1',
        })
        await start('test/setup/web.mjs', 5000)
    }
    if (mode === 'coverage') args.push('--coverage')
    else if (mode !== 'local') args.push('--mode', mode)
    const child = spawn(process.execPath, ['node_modules/vitest/vitest.mjs', ...args, ...filters], { stdio: 'inherit' })
    const [code] = await once(child, 'close')
    process.exitCode = code ?? 1
} finally {
    for (const child of servers) child.kill()
}
