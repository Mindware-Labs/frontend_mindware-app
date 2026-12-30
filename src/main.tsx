import '@fontsource-variable/geist/index.css'
import '@fontsource-variable/geist-mono/index.css'
import '@fontsource-variable/onest/index.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/tokens.css'
import './styles/base.css'
import { App } from './app/App'
import { Lab } from './lab/Lab'
import { ToastProvider } from './ui'

const inLab = location.pathname.startsWith('/laboratorio')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastProvider>
      {inLab ? <Lab /> : <App />}
    </ToastProvider>
  </StrictMode>,
)
