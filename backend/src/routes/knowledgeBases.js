import { Router } from 'express'
import { randomUUID } from 'node:crypto'
import { db } from '../database.js'
import { loadChatHistory } from '../services/chatHistory.js'
import { documentRoutes } from './documents.js'
import { answerQuestion } from './questions.js'

export const knowledgeBaseRoutes = Router()

knowledgeBaseRoutes.get('/', function listKnowledgeBases(req, res) {
  const bases = db.prepare(`
    SELECT b.id, b.name, b.documents, count(t.rowid) AS questions,
           count(DISTINCT t.chat) AS chats, max(t.rowid) AS latest
    FROM bases b
    LEFT JOIN turns t ON b.id = t.base
    WHERE b.email = ?
    GROUP BY b.id
    ORDER BY latest DESC, b.rowid DESC
  `).all(req.email)
  res.json(bases)
})

knowledgeBaseRoutes.post('/', function createKnowledgeBase(req, res) {
  const name = req.body?.name
  if (typeof name !== 'string' || !name.trim() || name.length > 80)
    return res.status(400).json({ error: 'Enter a name up to 80 characters.' })
  const id = randomUUID()
  db.prepare('INSERT INTO bases(id,email,name) VALUES(?,?,?)').run(id, req.email, name.trim())
  res.json({ id })
})

// Every route below must check ownership before accessing documents or chats.
knowledgeBaseRoutes.use('/:id', function requireOwnedBase(req, res, next) {
  req.base = db.prepare('SELECT id,name FROM bases WHERE id=? AND email=?').get(req.params.id, req.email)
  if (!req.base) return res.status(404).json({ error: 'Knowledge base unavailable.' })
  next()
})

knowledgeBaseRoutes.get('/:id', function getWorkspace(req, res) {
  res.json({ ...req.base, turns: loadChatHistory(req.base.id) })
})

knowledgeBaseRoutes.use('/:id/documents', documentRoutes)
knowledgeBaseRoutes.post('/:id/ask', answerQuestion)
