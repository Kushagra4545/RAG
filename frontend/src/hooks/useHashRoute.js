import { useEffect, useState } from 'react'

export function useHashRoute() {
  const [route, setRoute] = useState(location.hash.slice(1))

  useEffect(() => {
    function updateRoute() {
      setRoute(location.hash.slice(1))
    }
    window.addEventListener('hashchange', updateRoute)
    return () => window.removeEventListener('hashchange', updateRoute)
  }, [])

  useEffect(() => {
    const section = document.getElementById(route)
    if (section) section.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [route])

  return ['', 'how', 'specs'].includes(route) ? 'landing' : route
}
