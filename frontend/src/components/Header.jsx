import { useEffect, useState } from 'react'
import { BookOpen, ChartColumn, House, LogOut, Moon, Sun } from 'lucide-react'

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

export function Header({ email, isLandingPage, isBenchmark, onSignOut }) {
  return <header>
    <div className="container flex items-center justify-between gap-4">
      <a className="brand" href={email ? '#dashboard' : '#'}><BookOpen className="accent"/>NoteWise</a>
      {email && <nav>
        <a href="#dashboard" className={isBenchmark ? '' : 'active'}><House size={17}/>Dashboard</a>
        <a href="#benchmark" className={isBenchmark ? 'active' : ''}><ChartColumn size={17}/>Benchmark</a>
      </nav>}
      {!email && isLandingPage && <nav className="hidden md:flex">
        <a href="#">Overview</a>
        <a href="#how">How it works</a>
        <a href="#specs">Specs</a>
      </nav>}
      <div className="flex items-center gap-3 sm:gap-6 ml-auto md:ml-0">
        <ThemeToggle/>
        {email && <>
          <span className="hidden lg:block truncate max-w-44">{email}</span>
          <button aria-label="Sign out" onClick={onSignOut}><LogOut size={19}/></button>
        </>}
        {!email && isLandingPage && <>
          <a href="#login">Sign in</a>
          <a href="#signup" className="primary">Get started</a>
        </>}
      </div>
    </div>
  </header>
}
