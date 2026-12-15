import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'

const token = randomUUID()

export function startRagEngine() {
  const root = resolve(import.meta.dirname, '../../..')
  const python = process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python'
  const ai = spawn(resolve(root, '.venv', python), ['-m', 'uvicorn', 'api:app', '--port', '8000'], {
    cwd: resolve(root, 'Rag-Engine'), stdio: 'inherit', windowsHide: true,
    env: { ...process.env, AI_TOKEN: token },
  })
  ai.on('error', console.error)
  process.on('exit', () => ai.kill())
  return ai
}

export async function requestRagEngine(baseId, path, options = {}) {
  const response = await fetch(`http://127.0.0.1:8000/${baseId}/${path}`, {
    ...options,
    headers: { ...options.headers, Authorization: 'Bearer ' + token },
  })
  if (response.status >= 500) throw Error('Check the FastAPI terminal for details.')

  const data = await response.json()
  if (response.ok) return data

  const error = new Error('Document or question request rejected')
  error.status = response.status
  error.publicMessage = typeof data.detail === 'string' ? data.detail : 'Invalid request.'
  throw error
}
