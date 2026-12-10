import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import '@fontsource-variable/geist'
import './index.css'
import App from './App.tsx'
import SplashGate from './components/splash/SplashGate'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <SplashGate>
        <App />
      </SplashGate>
    </BrowserRouter>
  </StrictMode>,
)