import { useEffect, useState } from 'react'
import { Header } from './components/Header'
import { useHashRoute } from './hooks/useHashRoute'
import { Account } from './pages/Account'
import { Benchmark } from './pages/Benchmark'
import { Dashboard } from './pages/Dashboard'
import { Landing } from './pages/landing/Landing'
import { Workspace } from './pages/workspace/Workspace'
import { requestApi } from './services/api'

export function App() {
  const route = useHashRoute()
  const [session, setSession] = useState(null)
  const [error, setError] = useState('')
  const isLandingPage = ['', 'how', 'specs'].includes(route)
  const isBenchmark = route === 'benchmark'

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

  async function signOut() {
    try {
      await requestApi('/logout', 'POST')
      setSession({ googleEnabled: session.googleEnabled })
      location.hash = ''
    } catch (err) {
      setError(err.message)
    }
  }

  function renderPage() {
    if (isLandingPage) return <Landing/>
    if (!session) return null
    if (!session.email) {
      return <Account key={route} route={route} googleEnabled={session.googleEnabled} onSignIn={signIn}/>
    }
    if (isBenchmark) return <Benchmark/>
    if (route.startsWith('base/')) return <Workspace key={route} baseId={route.slice(5)}/>
    return <Dashboard email={session.email}/>
  }

  return <>
    <Header email={session?.email} isLandingPage={isLandingPage} isBenchmark={isBenchmark} onSignOut={signOut}/>
    {error && <p role="alert" className="text-center">{error}</p>}
    {renderPage()}
  </>
}
