import { Link } from 'react-router'
import type { Journey } from '../api/journeys'
import chevronRight from '../assets/icon-chevron-right.svg'
import clockIcon from '../assets/icon-clock.svg'
import { plannedSummary } from '../data/planned'
import './UsualJourneyCard.css'

export default function PlannedLaterCard({ journey }: { journey: Journey }) {
  const details = ['Planned', journey.startTime, plannedSummary(journey)].filter(Boolean)

  return (
    <Link className="usual-card usual-card--link" to={`/journeys/${journey._id}`}>
      <img src={clockIcon} alt="" width={24} height={24} />
      <div className="usual-card__text">
        <p className="usual-card__title">
          {journey.fromName} → {journey.toName}
        </p>
        <p className="usual-card__detail">{details.join(' · ')}</p>
      </div>
      <img className="usual-card__chevron" src={chevronRight} alt="" width={6} height={11} />
    </Link>
  )
}