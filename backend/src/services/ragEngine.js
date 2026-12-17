import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { ragEngineUrl } from '../config.js'

const engineUrl = ragEngineUrl || 'http://127.0.0.1:8000'
const engineToken = ragEngineUrl ? process.env.AI_TOKEN : randomUUID()

export function startRagEngine() {
  const projectRoot = resolve(import.meta.dirname, '../../..')
  const pythonExecutable = resolve(projectRoot, '.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python')
  const ragProcess = spawn(pythonExecutable, ['-m', 'uvicorn', 'api:app', '--port', '8000'], {
    cwd: resolve(projectRoot, 'Rag-Engine'), stdio: 'inherit', windowsHide: true,
    env: { ...process.env, AI_TOKEN: engineToken },
  })
  ragProcess.on('error', console.error)
  process.on('exit', () => ragProcess.kill())
  return ragProcess
}

export async function requestRagEngine(baseId, path, options = {}) {
  const response = await fetch(`${engineUrl}/${baseId}/${path}`, {
    ...options,
    redirect: 'error',
    headers: { ...options.headers, Authorization: 'Bearer ' + engineToken },
  })
  if (response.status >= 500) throw Error('Check the FastAPI terminal for details.')

  const data = await response.json()
  if (response.ok) return data

  const error = new Error('Document or question request rejected')
  error.status = response.status
  error.publicMessage = typeof data.detail === 'string' ? data.detail : 'Invalid request.'
  throw error
}
