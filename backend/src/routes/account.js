import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import { requireOwnedBase } from '../middleware/session.js'
import { deleteAccount, deleteChatHistory, deleteKnowledgeBase } from '../services/accountData.js'
import { deleteAllDocuments } from '../services/documents.js'

export const accountRoutes = Router()
const deletionTokensBySession = new Map()
const accountsBeingCleaned = new Set()
const activeRequestsByEmail = new Map()

// An upload or answer finishing after deletion could recreate data.
export function trackWorkspaceRequests(req, res, next) {
  const email = req.email
  if (accountsBeingCleaned.has(email)) {
    return res.status(409).json({ error: 'Account cleanup is in progress. Please wait.' })
  }
  activeRequestsByEmail.set(email, (activeRequestsByEmail.get(email) || 0) + 1)
  res.once('close', () => {
    const remainingRequests = activeRequestsByEmail.get(email) - 1
    if (remainingRequests) activeRequestsByEmail.set(email, remainingRequests)
    else activeRequestsByEmail.delete(email)
  })
  next()
}

accountRoutes.use((req, res, next) => {
  // A different account may have signed in from another tab.
  if (req.body?.email !== req.email) {
    return res.status(409).json({ error: 'Your account changed. Refresh the page before continuing.' })
  }
  if (accountsBeingCleaned.has(req.email) || activeRequestsByEmail.has(req.email)) {
    return res.status(409).json({ error: 'Wait for your other requests to finish, then try again.' })
  }
  next()
})

accountRoutes.delete('/history', async (req, res) => {
  await deleteChatHistory(req.email)
  res.json({ deleted: true })
})

accountRoutes.post('/confirm-deletion', (req, res) => {
  const { sessionId } = req
  const token = randomUUID()
  deletionTokensBySession.set(sessionId, token)
  setTimeout(() => {
    if (deletionTokensBySession.get(sessionId) === token) deletionTokensBySession.delete(sessionId)
  }, 5 * 60 * 1000).unref()
  res.json({ token })
})

accountRoutes.delete('/', async (req, res) => {
  const token = deletionTokensBySession.get(req.sessionId)
  if (!token || token !== req.body.token) {
    return res.status(400).json({ error: 'Please start the account deletion confirmation again.' })
  }
  deletionTokensBySession.delete(req.sessionId)
  await runCleanup(req.email, () => deleteAccount(req.email))
  res.clearCookie('sid').json({ deleted: true })
})

accountRoutes.delete('/documents', async (req, res) => {
  await runCleanup(req.email, () => deleteAllDocuments(req.email))
  res.json({ deleted: true })
})

accountRoutes.delete('/bases/:id', requireOwnedBase, async (req, res) => {
  await runCleanup(req.email, () => deleteKnowledgeBase(req.base.id))
  res.json({ deleted: true })
})

async function runCleanup(email, cleanup) {
  accountsBeingCleaned.add(email)
  try {
    await cleanup()
  } catch (error) {
    error.status = 503
    error.publicMessage = 'Deletion stopped. Your account remains active, but some documents may have been removed. Please retry.'
    throw error
  } finally {
    accountsBeingCleaned.delete(email)
  }
}
