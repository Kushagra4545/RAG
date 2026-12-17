import { db } from '../database.js'
import { deleteAllDocuments, deleteBaseDocuments } from './documents.js'

export function deleteChatHistory(email) {
  return db.query('DELETE FROM turns WHERE base IN (SELECT id FROM bases WHERE email=$1)', [email])
}

// Remove documents first so a failed cleanup can be retried. PostgreSQL cascades the remaining deletes.
export async function deleteKnowledgeBase(baseId) {
  await deleteBaseDocuments(baseId)
  await db.query('DELETE FROM bases WHERE id=$1', [baseId])
}

export async function deleteAccount(email) {
  await deleteAllDocuments(email)
  await db.query('DELETE FROM users WHERE email=$1', [email])
}
