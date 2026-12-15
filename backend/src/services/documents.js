import { db } from '../database.js'
import { requestRagEngine } from './ragEngine.js'

const updateDocumentCount = db.prepare('UPDATE bases SET documents=? WHERE id=?')

// Each document endpoint returns the current list, including after uploads and removals.
async function fetchDocumentList(baseId, path, options) {
  const documents = await requestRagEngine(baseId, path, options)
  updateDocumentCount.run(documents.length, baseId)
  return documents
}

export function listDocuments(baseId) {
  return fetchDocumentList(baseId, 'documents')
}

export function uploadDocument(baseId, contentType, body) {
  return fetchDocumentList(baseId, 'documents', {
    method: 'POST',
    headers: { 'Content-Type': contentType },
    body,
  })
}

export function removeDocument(baseId, documentId) {
  return fetchDocumentList(baseId, 'documents/' + documentId, { method: 'DELETE' })
}

export async function deleteAllDocuments(email) {
  const bases = db.prepare('SELECT id FROM bases WHERE email=?').all(email)
  for (const { id } of bases) await deleteBaseDocuments(id)
}

export async function deleteBaseDocuments(baseId) {
  const documents = await listDocuments(baseId)
  let remaining = documents
  for (const document of documents) {
    remaining = await removeDocument(baseId, document.id)
  }
  if (remaining.length) throw Error('Document removal incomplete')
}
