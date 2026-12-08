import { Link } from 'react-router'
import type { UsualJourney } from '../api/usualJourneys'
import chevronRight from '../assets/icon-chevron-right.svg'
import clockIcon from '../assets/icon-clock.svg'
import { modeInfo } from '../data/modes'
import './UsualJourneyCard.css'

type UsualJourneyCardProps = {
  journey: UsualJourney
  href?: string
}

function totalDistance(journey: UsualJourney) {
  if (journey.legs.some((leg) => leg.distanceKm === null)) return null
  const total = journey.legs.reduce((sum, leg) => sum + (leg.distanceKm ?? 0), 0)
  return `${total.toLocaleString('en', { maximumFractionDigits: 1 })} km`
}

export default function UsualJourneyCard({ journey, href }: UsualJourneyCardProps) {
  const details = [
    'Usual',
    journey.startTime,
    ...journey.legs.map((leg) => modeInfo(leg.mode).label),
    totalDistance(journey),
  ].filter(Boolean)

  const content = (
    <>
      <img src={clockIcon} alt="" width={24} height={24} />
      <div className="usual-card__text">
        <p className="usual-card__title">
          {journey.fromPlaceId.name} → {journey.toPlaceId.name}
        </p>
        <p className="usual-card__detail">{details.join(' · ')}</p>
      </div>
    </>
  )

  if (href) {
    return (
      <Link className="usual-card usual-card--link" to={href}>
        {content}
        <img className="usual-card__chevron" src={chevronRight} alt="" width={20} height={20} />
      </Link>
    )
  }

  return <div className="usual-card">{content}</div>
}
