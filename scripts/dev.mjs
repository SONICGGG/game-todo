import { spawn } from 'node:child_process'
import electronPath from 'electron'
import { createServer } from 'vite'

const DEV_PORT = 5273
const DEV_URL = `http://localhost:${DEV_PORT}`

function runTsc() {
  return new Promise((resolve, reject) => {
    const proc = spawn('npx', ['tsc', '-p', 'tsconfig.electron.json'], {
      stdio: 'inherit',
      shell: true
    })
    proc.on('exit', (code) => {
      if (code === 0) resolve()
      else reject(new Error(`编译主进程失败 (tsc exit ${code})`))
    })
  })
}

const server = await createServer({
  server: { port: DEV_PORT, strictPort: true }
})
await server.listen()
console.log(`\n[dev] Vite 已启动: ${DEV_URL}`)

try {
  await runTsc()
} catch (err) {
  console.error(String(err))
  await server.close()
  process.exit(1)
}

console.log('[dev] 启动 Electron...\n')

const child = spawn(String(electronPath), ['.'], {
  stdio: 'inherit',
  env: { ...process.env, VITE_DEV_SERVER_URL: DEV_URL, NODE_ENV: 'development' }
})

async function shutdown(code) {
  await server.close().catch(() => undefined)
  process.exit(code ?? 0)
}

child.on('close', (code) => void shutdown(code))
process.on('SIGINT', () => {
  child.kill()
  void shutdown(0)
})
