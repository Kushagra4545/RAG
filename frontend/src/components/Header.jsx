import { useEffect, useState } from 'react'
import { BookOpen, ChartColumn, CircleUserRound, House, LogOut, Moon, Sun } from 'lucide-react'

function ThemeToggle() {
  const [light, setLight] = useState(localStorage.theme === 'light')

  useEffect(() => {
    document.documentElement.classList.toggle('light', light)
    localStorage.theme = light ? 'light' : 'dark'
  }, [light])

  return <button aria-label="Toggle theme" onClick={() => setLight(!light)}>
    {light ? <Moon size={20}/> : <Sun size={20}/>}
  </button>
}

export function Header({ email, page, onSignOut }) {
  const showLandingLinks = !email && page === 'landing'
  const dashboardActive = page !== 'benchmark' && page !== 'settings'

  return <header>
    <div className="container flex items-center justify-between gap-4">
      <a className="brand" href={email ? '#dashboard' : '#'}><BookOpen className="accent"/>NoteWise</a>
      {email && <nav>
        <a href="#dashboard" className={dashboardActive ? 'active' : ''}><House size={17}/>Dashboard</a>
        <a href="#benchmark" className={page === 'benchmark' ? 'active' : ''}><ChartColumn size={17}/>Benchmark</a>
      </nav>}
      {showLandingLinks && <nav className="hidden md:flex">
        <a href="#">Overview</a>
        <a href="#how">How it works</a>
        <a href="#specs">Specs</a>
      </nav>}
      <div className="flex items-center gap-3 sm:gap-6 ml-auto md:ml-0">
        <ThemeToggle/>
        {email && <>
          <a href="#settings" title="Account settings" aria-label={'Account settings for ' + email}
            className={'flex items-center gap-2 ' + (page === 'settings' ? 'accent' : '')}>
            <CircleUserRound size={20}/>
            <span className="hidden sm:block truncate max-w-32 lg:max-w-44">{email}</span>
          </a>
          <button aria-label="Sign out" onClick={onSignOut}><LogOut size={19}/></button>
        </>}
        {showLandingLinks && <>
          <a href="#login">Sign in</a>
          <a href="#signup" className="primary">Get started</a>
        </>}
      </div>
    </div>
  </header>
}
