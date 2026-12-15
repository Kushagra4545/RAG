import { useEffect, useState } from 'react'
import { Header } from './components/Header'
import { useHashRoute } from './hooks/useHashRoute'
import { AuthPage } from './pages/account/AuthPage'
import { AccountSettings } from './pages/account/AccountSettings'
import { Benchmark } from './pages/Benchmark'
import { Dashboard } from './pages/Dashboard'
import { Landing } from './pages/landing/Landing'
import { Workspace } from './pages/workspace/Workspace'
import { requestApi } from './services/api'

export function App() {
  const page = useHashRoute()
  const [session, setSession] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    requestApi('/session').then(setSession).catch(err => {
      setSession({})
      setError(err.message)
    })
  }, [])

  function signIn(email) {
    setSession({ ...session, email })
    setError('')
    location.hash = 'dashboard'
  }

  function endSession() {
    setSession({ googleEnabled: session.googleEnabled })
    setError('')
    location.hash = ''
  }

  async function signOut() {
    try {
      await requestApi('/logout', 'POST')
      endSession()
    } catch (err) {
      setError(err.message)
    }
  }

  function renderPage() {
    if (page === 'landing') return <Landing/>
    if (!session) return null
    if (!session.email) {
      return <AuthPage key={page} route={page} googleEnabled={session.googleEnabled} onSignIn={signIn}/>
    }
    if (page === 'benchmark') return <Benchmark/>
    if (page === 'settings') return <AccountSettings email={session.email} onAccountDeleted={endSession}/>
    if (page.startsWith('base/')) return <Workspace key={page} baseId={page.slice(5)}/>
    return <Dashboard email={session.email}/>
  }

  return <>
    <Header email={session?.email} page={page} onSignOut={signOut}/>
    {error && <p role="alert" className="text-center">{error}</p>}
    {renderPage()}
  </>
}
