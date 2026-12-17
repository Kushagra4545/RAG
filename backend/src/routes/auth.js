import { Router } from 'express'
import { randomUUID, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { db } from '../database.js'
import { createSession, signOut } from '../middleware/session.js'
import { googleEnabled, startGoogleLogin, finishGoogleLogin } from './googleAuth.js'

export const authRoutes = Router()
const hashPassword = promisify(scrypt)

authRoutes.get('/session', (req, res) => res.json({ email: req.email, googleEnabled }))
authRoutes.post('/logout', signOut)
authRoutes.get('/auth/google', startGoogleLogin)
authRoutes.get('/auth/google/callback', finishGoogleLogin)

authRoutes.post(['/signup', '/login'], function validateCredentials(req, res, next) {
  const { email, password } = req.body || {}
  const validEmail = typeof email === 'string' && email.length <= 254 && /^\S+@\S+\.\S+$/.test(email)
  const validPassword = typeof password === 'string' && password.length >= 8 && password.length <= 256
  if (!validEmail || !validPassword) {
    return res.status(400).json({ error: 'Enter a valid email and an 8–256 character password.' })
  }
  req.body.email = email.toLowerCase()
  next()
})

authRoutes.post('/signup', async function createAccount(req, res) {
  const { email, password } = req.body
  const salt = randomUUID()
  const passwordHash = await hashPassword(password, salt, 64)
  const result = await db.query('INSERT INTO users(email, salt, hash) VALUES($1,$2,$3) ON CONFLICT DO NOTHING', [email, salt, passwordHash])
  if (!result.rowCount) {
    return res.status(409).json({ error: 'Email already registered. Sign in instead.' })
  }
  await createSession(res, email)
  res.json({ email })
})

authRoutes.post('/login', async function signInWithPassword(req, res) {
  const { email, password } = req.body
  const { rows: [user] } = await db.query('SELECT salt FROM users WHERE email=$1', [email])
  // Perform the same hash calculation for unknown and Google-only accounts.
  const passwordHash = await hashPassword(password, user?.salt || randomUUID(), 64)
  // The account could have been deleted while scrypt was running.
  const { rows: [currentUser] } = await db.query('SELECT hash FROM users WHERE email=$1', [email])
  if (!currentUser?.hash || !timingSafeEqual(currentUser.hash, passwordHash)) {
    return res.status(401).json({ error: 'Incorrect email or password.' })
  }
  await createSession(res, email)
  res.json({ email })
})
