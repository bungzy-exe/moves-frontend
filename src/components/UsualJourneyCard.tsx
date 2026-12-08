import type { UsualJourney } from '../api/usualJourneys'
import clockIcon from '../assets/icon-clock.svg'
import { modeInfo } from '../data/modes'
import './UsualJourneyCard.css'

type UsualJourneyCardProps = {
  journey: UsualJourney
}

function totalDistance(journey: UsualJourney) {
  if (journey.legs.some((leg) => leg.distanceKm === null)) return null
  const total = journey.legs.reduce((sum, leg) => sum + (leg.distanceKm ?? 0), 0)
  return `${total.toLocaleString('en', { maximumFractionDigits: 1 })} km`
}

export default function UsualJourneyCard({ journey }: UsualJourneyCardProps) {
  const details = [
    'Usual',
    journey.startTime,
    ...journey.legs.map((leg) => modeInfo(leg.mode).label),
    totalDistance(journey),
  ].filter(Boolean)

  return (
    <div className="usual-card">
      <img src={clockIcon} alt="" width={24} height={24} />
      <div className="usual-card__text">
        <p className="usual-card__title">
          {journey.fromPlaceId.name} → {journey.toPlaceId.name}
        </p>
        <p className="usual-card__detail">{details.join(' · ')}</p>
      </div>
    </div>
  )
}