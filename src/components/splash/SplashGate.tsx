import { useCallback, useState, type ReactNode } from 'react'
import Splash from './Splash'

// The splash plays only on the first visit in a browser (Figma note "Splash · first visit only").
// Add ?splash to the address to watch it again.
const SEEN_KEY = 'moves:splash-seen'

function shouldPlay() {
  if (new URLSearchParams(window.location.search).has('splash')) return true
  try {
    return localStorage.getItem(SEEN_KEY) === null
  } catch {
    return true
  }
}

export default function SplashGate({ children }: { children: ReactNode }) {
  const [playing, setPlaying] = useState(shouldPlay)

  const finish = useCallback(() => {
    try {
      localStorage.setItem(SEEN_KEY, '1')
    } catch {
      // Storage blocked: the splash simply plays again next time.
    }
    setPlaying(false)
  }, [])

  return (
    <>
      <div inert={playing}>{children}</div>
      {playing && <Splash onDone={finish} />}
    </>
  )
}
