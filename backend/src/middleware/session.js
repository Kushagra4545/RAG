import { randomUUID } from 'node:crypto'
import { db } from '../database.js'
import { production } from '../config.js'

const sessionDurationMs = 7 * 24 * 60 * 60 * 1000

export async function loadSession(req, res, next) {
  res.set('Cache-Control', 'no-store')
  req.sessionId = req.headers.cookie?.match(/(?:^|; )sid=([\w-]+)/)?.[1] || ''
  const { rows } = await db.query('SELECT email FROM sessions WHERE id=$1 AND expires>$2', [req.sessionId, Date.now()])
  req.email = rows[0]?.email
  next()
}

export async function createSession(res, email) {
  const sessionId = randomUUID()
  await db.query('INSERT INTO sessions (id,email,expires) VALUES ($1,$2,$3)', [sessionId, email, Date.now() + sessionDurationMs])
  res.cookie('sid', sessionId, { httpOnly: true, secure: production, sameSite: 'strict', maxAge: sessionDurationMs })
}

export async function signOut(req, res) {
  await db.query('DELETE FROM sessions WHERE id=$1', [req.sessionId])
  res.clearCookie('sid').json({})
}

export function requireSession(req, res, next) {
  if (!req.email) return res.status(401).json({ error: 'Please sign in again.' })
  next()
}

export async function requireOwnedBase(req, res, next) {
  const { rows } = await db.query('SELECT id,name FROM bases WHERE id=$1 AND email=$2', [req.params.id, req.email])
  req.base = rows[0]
  if (!req.base) return res.status(404).json({ error: 'Knowledge base unavailable.' })
  next()
}
