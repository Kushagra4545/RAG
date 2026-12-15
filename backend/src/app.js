import express from 'express'
import { resolve } from 'node:path'
import { authRoutes } from './routes/auth.js'
import { accountRoutes, trackWorkspaceRequests } from './routes/account.js'
import { loadSession, requireSession } from './middleware/session.js'
import { knowledgeBaseRoutes } from './routes/knowledgeBases.js'
import { getBenchmark } from './routes/benchmark.js'

export const app = express()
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
app.use(express.static(resolve(import.meta.dirname, '../../frontend/dist')))
