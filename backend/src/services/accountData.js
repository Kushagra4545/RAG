import { db } from '../database.js'
import { deleteAllDocuments, deleteBaseDocuments } from './documents.js'

export function deleteChatHistory(email) {
  db.prepare('DELETE FROM turns WHERE base IN (SELECT id FROM bases WHERE email=?)').run(email)
}

// Keep the base IDs available for retries if document removal fails.
export async function deleteKnowledgeBase(baseId) {
  await deleteBaseDocuments(baseId)
  runTransaction(() => {
    db.prepare('DELETE FROM turns WHERE base=?').run(baseId)
    db.prepare('DELETE FROM bases WHERE id=?').run(baseId)
  })
}

export async function deleteAccount(email) {
  await deleteAllDocuments(email)
  runTransaction(() => {
    deleteChatHistory(email)
    db.prepare('DELETE FROM bases WHERE email=?').run(email)
    db.prepare('DELETE FROM sessions WHERE email=?').run(email)
    db.prepare('DELETE FROM users WHERE email=?').run(email)
  })
}

function runTransaction(operation) {
  db.exec('BEGIN IMMEDIATE')
  try {
    operation()
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}
