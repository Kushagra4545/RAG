import { Router, raw } from 'express'
import { listDocuments, removeDocument, uploadDocument } from '../services/documents.js'

export const documentRoutes = Router()

// The multipart envelope adds a small overhead to the 25 MB file limit.
const readUpload = raw({ type: 'multipart/form-data', limit: '26mb' })

documentRoutes.get('/', async (req, res) => {
  res.json(await listDocuments(req.base.id))
})

documentRoutes.post('/', readUpload, async (req, res) => {
  res.json(await uploadDocument(req.base.id, req.get('Content-Type'), req.body))
})

documentRoutes.delete('/:documentId', async (req, res) => {
  const { documentId } = req.params
  if (!/^\d+$/.test(documentId)) return res.sendStatus(400)
  res.json(await removeDocument(req.base.id, documentId))
})
