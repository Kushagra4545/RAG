import express from 'express'
import { resolve } from 'node:path'
import { production, ragEngineUrl } from './config.js'
import { db } from './database.js'
import { authRoutes } from './routes/auth.js'
import { accountRoutes, trackWorkspaceRequests } from './routes/account.js'
import { loadSession, requireSession } from './middleware/session.js'
import { knowledgeBaseRoutes } from './routes/knowledgeBases.js'
import { getBenchmark } from './routes/benchmark.js'

export const app = express()
app.get('/health', async (req, res) => {
  let dependency = 'PostgreSQL'
  try {
    await db.query('SELECT 1')
    if (ragEngineUrl) {
      dependency = 'RAG /health'
      const response = await fetch(ragEngineUrl + '/health', { signal: AbortSignal.timeout(10000) })
      if (!response.ok) {
        console.error('Health check failed: RAG /health returned HTTP', response.status)
        return res.status(503).json({ status: 'unavailable' })
      }
    }
    res.json({ status: 'ok' })
  } catch (error) {
    console.error('Health check failed:', dependency, error.cause?.code || error.code || error.name)
    res.status(503).json({ status: 'unavailable' })
  }
})
app.use('/api', express.json(), loadSession, authRoutes, requireSession)
app.use('/api/account', accountRoutes)
app.use('/api/bases', trackWorkspaceRequests, knowledgeBaseRoutes)
app.get('/api/benchmark', getBenchmark)

app.use(function handleRequestError(error, req, res, next) {
  if (error.status) {
    return res.status(error.status).json({ error: error.publicMessage || 'Invalid request or file too large.' })
  }
  console.error(error.message)
  res.status(503).json({ error: 'Request failed. Check FastAPI and PostgreSQL, then retry.' })
})
if (!production) app.use(express.static(resolve(import.meta.dirname, '../../frontend/dist')))
