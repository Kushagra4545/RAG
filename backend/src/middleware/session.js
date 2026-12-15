import { randomUUID } from 'node:crypto'
import { db } from '../database.js'

const sessionDurationMs = 7 * 24 * 60 * 60 * 1000

export function loadSession(req, res, next) {
  res.set('Cache-Control', 'no-store')
  req.sessionId = req.headers.cookie?.match(/(?:^|; )sid=([\w-]+)/)?.[1] || ''
  req.email = db.prepare('SELECT email FROM sessions WHERE id=? AND expires>?').get(req.sessionId, Date.now())?.email
  next()
}

export function createSession(res, email) {
  const sessionId = randomUUID()
  db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(sessionId, email, Date.now() + sessionDurationMs)
  res.cookie('sid', sessionId, { httpOnly: true, sameSite: 'strict', maxAge: sessionDurationMs })
}

export function signOut(req, res) {
  db.prepare('DELETE FROM sessions WHERE id=?').run(req.sessionId)
  res.clearCookie('sid').json({})
}

export function requireSession(req, res, next) {
  if (!req.email) return res.status(401).json({ error: 'Please sign in again.' })
  next()
}

export function requireOwnedBase(req, res, next) {
  req.base = db.prepare('SELECT id,name FROM bases WHERE id=? AND email=?').get(req.params.id, req.email)
  if (!req.base) return res.status(404).json({ error: 'Knowledge base unavailable.' })
  next()
}
