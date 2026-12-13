import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import '@fontsource-variable/geist'
import './index.css'
import App from './App.tsx'
import SplashGate from './components/splash/SplashGate'
import ErrorBoundary from './components/ErrorBoundary'
import SessionDialog from './components/SessionDialog'


// iOS reports an app opened from the home screen through navigator.standalone.
const installed =
  (navigator as Navigator & { standalone?: boolean }).standalone === true ||
  window.matchMedia('(display-mode: standalone)').matches
document.documentElement.classList.toggle('standalone', installed)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <SplashGate>
        <ErrorBoundary>
          <App />
          <SessionDialog />
        </ErrorBoundary>
      </SplashGate>
    </BrowserRouter>
  </StrictMode>,
)