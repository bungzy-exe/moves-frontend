import bike from '../assets/splash/cycle.png'
import bus from '../assets/splash/bus.png'
import walk from '../assets/splash/walkA.png'
import type { Mode } from '../data/modes'
import './TravellerBadge.css'

const IMAGES: Partial<Record<Mode, string>> = { walk, bike, bus, train: bus, tram: bus }

type TravellerBadgeProps = { mode: Mode | null }

export default function TravellerBadge({ mode }: TravellerBadgeProps) {
  const src = mode ? IMAGES[mode] : undefined
  if (!src) return null
  return (
    <div className="traveller-badge" aria-hidden="true">
      <img src={src} alt="" />
    </div>
  )
}