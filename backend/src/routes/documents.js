import { Router, raw } from 'express'
import { db } from '../database.js'
import { requestRagEngine } from '../services/ragEngine.js'

export const documentRoutes = Router()

// The multipart envelope adds a small overhead to the 25 MB file limit.
const readUpload = raw({ type: 'multipart/form-data', limit: '26mb' })

documentRoutes.get('/', async function listDocuments(req, res) {
  const documents = await requestRagEngine(req.base.id, 'documents')
  sendDocumentList(res, req.base.id, documents)
})

documentRoutes.post('/', readUpload, async function uploadDocument(req, res) {
  const documents = await requestRagEngine(req.base.id, 'documents', {
    method: 'POST',
    headers: { 'Content-Type': req.get('Content-Type') },
    body: req.body,
  })
  sendDocumentList(res, req.base.id, documents)
})

documentRoutes.delete('/:documentId', async function removeDocument(req, res) {
  const { documentId } = req.params
  if (!/^\d+$/.test(documentId)) return res.sendStatus(400)
  const documents = await requestRagEngine(req.base.id, 'documents/' + documentId, { method: 'DELETE' })
  sendDocumentList(res, req.base.id, documents)
})

function sendDocumentList(res, baseId, documents) {
  db.prepare('UPDATE bases SET documents=? WHERE id=?').run(documents.length, baseId)
  res.json(documents)
}
