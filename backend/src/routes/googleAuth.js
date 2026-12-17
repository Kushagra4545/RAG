import { existsSync, readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'
import * as oidc from 'openid-client'
import { createSession } from '../middleware/session.js'
import { db } from '../database.js'

const envFile = new URL('../../../.env', import.meta.url)
const env = existsSync(envFile) ? parseEnv(readFileSync(envFile, 'utf8')) : {}
const clientId = process.env.GOOGLE_CLIENT_ID ?? env.GOOGLE_CLIENT_ID
const clientSecret = process.env.GOOGLE_CLIENT_SECRET ?? env.GOOGLE_CLIENT_SECRET
export const googleEnabled = Boolean(clientId && clientSecret)

const pendingLogins = new Map()
const loginLifetimeMs = 10 * 60 * 1000
const callbackPath = '/api/auth/google/callback'
let googleClient

async function getGoogleClient() {
  if (!googleClient) {
    const issuer = new URL('https://accounts.google.com')
    googleClient = await oidc.discovery(issuer, clientId, clientSecret)
    oidc.enableNonRepudiationChecks(googleClient)
  }
  return googleClient
}

export async function startGoogleLogin(req, res) {
  // Only allow the local Express and Vite origins as callback destinations.
  const host = req.get('host')
  if (!googleEnabled || !/^(localhost|127\.0\.0\.1):(3000|5173)$/.test(host)) {
    return res.redirect('/#login/google-unavailable')
  }

  try {
    const client = await getGoogleClient()
    const redirectUri = 'http://' + host + callbackPath
    const state = oidc.randomState()
    const nonce = oidc.randomNonce()
    const verifier = oidc.randomPKCECodeVerifier()
    const url = oidc.buildAuthorizationUrl(client, {
      redirect_uri: redirectUri,
      scope: 'openid email',
      state,
      nonce,
      code_challenge: await oidc.calculatePKCECodeChallenge(verifier),
      code_challenge_method: 'S256',
    })

    // Keep the verifier on the server and bind this attempt to the initiating browser.
    const loginId = crypto.randomUUID()
    pendingLogins.set(loginId, { state, nonce, verifier, redirectUri })
    setTimeout(() => pendingLogins.delete(loginId), loginLifetimeMs).unref()
    res.cookie('google_login', loginId, {
      httpOnly: true, sameSite: 'lax', path: callbackPath, maxAge: loginLifetimeMs,
    })
    res.redirect(url.href)
  } catch {
    res.redirect('/#login/google-failed')
  }
}

export async function finishGoogleLogin(req, res) {
  res.set('Referrer-Policy', 'no-referrer')
  try {
    const claims = await verifyGoogleCallback(req, res)
    const email = findOrCreateGoogleUser(claims)
    if (!email) return res.redirect('/#login/email-in-use')
    createSession(res, email)
    res.redirect('/#dashboard')
  } catch {
    res.redirect('/#login/google-failed')
  }
}

async function verifyGoogleCallback(req, res) {
  const loginId = req.headers.cookie?.match(/(?:^|; )google_login=([\w-]+)/)?.[1]
  const login = pendingLogins.get(loginId)
  pendingLogins.delete(loginId)
  res.clearCookie('google_login', { path: callbackPath })
  if (!login || req.query.state !== login.state || req.query.error) {
    throw Error('Invalid or expired login')
  }

  const callback = new URL(login.redirectUri)
  if (callback.host !== req.get('host')) throw Error('Unexpected callback host')
  callback.search = new URL(req.originalUrl, callback.origin).search
  const tokens = await oidc.authorizationCodeGrant(await getGoogleClient(), callback, {
    expectedState: login.state,
    expectedNonce: login.nonce,
    pkceCodeVerifier: login.verifier,
  })
  const claims = tokens.claims()
  if (claims.email_verified !== true || typeof claims.email !== 'string' || !claims.email) {
    throw Error('Google did not verify the email')
  }
  return claims
}

function findOrCreateGoogleUser(claims) {
  // A Google subject is stable even if the email changes. Never merge accounts by email.
  const user = db.prepare('SELECT email FROM users WHERE google_id=?').get(claims.sub)
  if (user) return user.email

  const email = claims.email.toLowerCase()
  const result = db.prepare('INSERT OR IGNORE INTO users(email, google_id) VALUES (?, ?)').run(email, claims.sub)
  return result.changes ? email : null
}
