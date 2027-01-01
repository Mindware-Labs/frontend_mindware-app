import '@fontsource-variable/geist/index.css'
import '@fontsource-variable/geist-mono/index.css'
import '@fontsource-variable/onest/index.css'
import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/tokens.css'
import './styles/base.css'
import { App } from './app/App'
import { ToastProvider } from './ui'

// Solo al desarrollar: en la versión publicada no existe.
const Lab = import.meta.env.DEV && location.pathname.startsWith('/laboratorio') && lazy(() => import('./lab/Lab').then(({ Lab }) => ({ default: Lab })))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastProvider>
      {Lab ? (
        <Suspense>
          <Lab />
        </Suspense>
      ) : (
        <App />
      )}
    </ToastProvider>
  </StrictMode>,
)
