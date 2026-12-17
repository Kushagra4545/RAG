import { db } from '../database.js'
import { requestRagEngine } from './ragEngine.js'

// Each document endpoint returns the current list, including after uploads and removals.
async function fetchDocumentList(baseId, path, options) {
  const documents = await requestRagEngine(baseId, path, options)
  await db.query('UPDATE bases SET documents=$1 WHERE id=$2', [documents.length, baseId])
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
  const { rows: bases } = await db.query('SELECT id FROM bases WHERE email=$1', [email])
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
