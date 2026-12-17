import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

const envFile = resolve(import.meta.dirname, '../../.env')
if (existsSync(envFile)) process.loadEnvFile(envFile)

export const production = process.env.NODE_ENV === 'production' || Boolean(process.env.RAILWAY_ENVIRONMENT)
export const ragEngineUrl = process.env.RAG_ENGINE_URL?.trim().replace(/\/+$/, '')
export const frontendUrl = process.env.FRONTEND_URL?.trim().replace(/\/+$/, '')

if (!process.env.DATABASE_URL) throw Error('DATABASE_URL is required')
if (production && !ragEngineUrl) throw Error('RAG_ENGINE_URL is required in production')
if (ragEngineUrl) {
  if (!process.env.AI_TOKEN?.trim()) throw Error('AI_TOKEN is required for a remote RAG engine')
  const url = new URL(ragEngineUrl)
  if (!['http:', 'https:'].includes(url.protocol) || url.origin !== ragEngineUrl) {
    throw Error('RAG_ENGINE_URL must be an HTTP or HTTPS origin')
  }
}
if (frontendUrl && (!frontendUrl.startsWith('https://') || new URL(frontendUrl).origin !== frontendUrl)) {
  throw Error('FRONTEND_URL must be an HTTPS origin')
}
