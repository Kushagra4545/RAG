import { useState } from 'react'
import { BookOpen } from 'lucide-react'
import googleLogo from '../../google-logo.png'
import { requestApi } from '../../services/api'

const loginErrors = {
  'login/google-failed': 'Google sign-in was cancelled or failed. Please try again.',
  'login/google-unavailable': 'Google sign-in is unavailable at this address.',
  'login/email-in-use': 'An account already uses this email. Sign in with your password or choose another Google account.',
}

export function AuthPage({ route, googleEnabled, onSignIn }) {
  const isSignUp = route === 'signup'
  const [error, setError] = useState(Object.hasOwn(loginErrors, route) ? loginErrors[route] : '')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function submitAccountForm(event) {
    event.preventDefault()
    setIsSubmitting(true)
    try {
      const credentials = Object.fromEntries(new FormData(event.currentTarget))
      const { email } = await requestApi(isSignUp ? '/signup' : '/login', 'POST', credentials)
      onSignIn(email)
    } catch (err) {
      setError(err.message)
      setIsSubmitting(false)
    }
  }

  return <main className="account grid place-items-center px-4">
    <form onSubmit={submitAccountForm} className="panel w-full max-w-md p-7 sm:p-10">
      <div className="tile mx-auto"><BookOpen/></div>
      <h1 className="text-center text-3xl font-bold mt-6">{isSignUp ? 'Create your account' : 'Welcome back'}</h1>
      <p className="muted text-center mt-3 mb-8">{isSignUp ? 'Build your first study library.' : 'Sign in to your study library.'}</p>
      <label>Email<input required type="email" name="email" autoComplete="email" placeholder="you@example.com"/></label>
      <label>Password<input required type="password" name="password" minLength={8} maxLength={256} autoComplete={isSignUp ? 'new-password' : 'current-password'} placeholder="At least 8 characters"/></label>
      {error && <p role="alert">{error}</p>}
      <button disabled={isSubmitting} className="primary w-full">{isSignUp ? 'Create account' : 'Sign in'}</button>
      {googleEnabled && <>
        <div className="muted flex items-center gap-3 my-5 text-sm">
          <span className="flex-1 border-t"/>or<span className="flex-1 border-t"/>
        </div>
        <a href="/api/auth/google" className="google-sign-in">
          <img src={googleLogo} alt="" width="20" height="20"/>
          Continue with Google
        </a>
      </>}
      <p className="text-center mt-6 muted">{isSignUp ? 'Already have an account? ' : 'New to NoteWise? '}
        <a className="accent" href={isSignUp ? '#login' : '#signup'}>{isSignUp ? 'Sign in' : 'Create account'}</a></p>
    </form>
  </main>
}
