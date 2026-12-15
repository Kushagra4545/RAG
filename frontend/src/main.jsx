import { createRoot } from 'react-dom/client'
import { App } from './App'
import '@fontsource-variable/inter'
import './styles/global.css'
import './styles/landing.css'
import './styles/account.css'
import './styles/workspace.css'

createRoot(document.getElementById('root')).render(<App/>)
