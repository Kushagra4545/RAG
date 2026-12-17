import { Router } from 'express'
import { randomUUID } from 'node:crypto'
import { db } from '../database.js'
import { requireOwnedBase } from '../middleware/session.js'
import { loadChatHistory } from '../services/chatHistory.js'
import { documentRoutes } from './documents.js'
import { answerQuestion } from './questions.js'

export const knowledgeBaseRoutes = Router()

knowledgeBaseRoutes.get('/', async function listKnowledgeBases(req, res) {
  const { rows: bases } = await db.query(`
    SELECT b.id, b.name, b.documents, count(t.id)::int AS questions,
           count(DISTINCT t.chat)::int AS chats, max(t.id)::int AS latest
    FROM bases b
    LEFT JOIN turns t ON b.id = t.base
    WHERE b.email = $1
    GROUP BY b.id
    ORDER BY latest DESC NULLS LAST, b.creation_order DESC
  `, [req.email])
  res.json(bases)
})

knowledgeBaseRoutes.post('/', async function createKnowledgeBase(req, res) {
  const name = req.body?.name
  if (typeof name !== 'string' || !name.trim() || name.length > 80)
    return res.status(400).json({ error: 'Enter a name up to 80 characters.' })
  const id = randomUUID()
  await db.query('INSERT INTO bases(id,email,name) VALUES($1,$2,$3)', [id, req.email, name.trim()])
  res.json({ id })
})

// Every route below must check ownership before accessing documents or chats.
knowledgeBaseRoutes.use('/:id', requireOwnedBase)

knowledgeBaseRoutes.get('/:id', async function getWorkspace(req, res) {
  res.json({ ...req.base, turns: await loadChatHistory(req.base.id) })
})

knowledgeBaseRoutes.use('/:id/documents', documentRoutes)
knowledgeBaseRoutes.post('/:id/ask', answerQuestion)
