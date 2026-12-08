import { Link } from 'react-router'
import type { UsualAnswer } from '../api/journeys'
import type { UsualJourney } from '../api/usualJourneys'
import chevronRight from '../assets/icon-chevron-right.svg'
import { formatKm } from '../data/distance'
import { formatKg, journeyGrams } from '../data/emissions'
import { modeInfo } from '../data/modes'
import Button from './Button'
import './AnswerCard.css'

type AnswerCardProps = {
  journey: UsualJourney
  saving: UsualAnswer | null
  href?: string
  onAsUsual: () => void
  onSomethingElse: () => void
  onSkip: () => void
}

function co2Text(journey: UsualJourney) {
  const grams = journeyGrams(journey.legs)
  return grams === null ? null : `${formatKg(grams)} CO₂e`
}

function usualSummary(journey: UsualJourney) {
  const modes = journey.legs.map((leg) => modeInfo(leg.mode).label).join(' · ')
  const knownDistance = journey.legs.every((leg) => leg.distanceKm !== null)
  const knownDuration = journey.legs.every((leg) => leg.durationMin !== null)
  const distance = journey.legs.reduce((sum, leg) => sum + (leg.distanceKm ?? 0), 0)
  const duration = journey.legs.reduce((sum, leg) => sum + (leg.durationMin ?? 0), 0)
  return [
    modes,
    knownDistance && distance > 0 ? formatKm(distance) : null,
    knownDuration && duration > 0 ? `${duration} min` : null,
    co2Text(journey),
  ]
    .filter(Boolean)
    .join(' · ')
}

export default function AnswerCard({
  journey,
  saving,
  href,
  onAsUsual,
  onSomethingElse,
  onSkip,
}: AnswerCardProps) {
  const mainLeg = journey.legs.reduce<(typeof journey.legs)[number] | undefined>(
    (best, leg) => (!best || (leg.distanceKm ?? 0) > (best.distanceKm ?? 0) ? leg : best),
    undefined,
  )
  const firstMode = modeInfo(mainLeg?.mode ?? 'walk')
  const titleId = `answer-${journey._id}`
  const busy = saving !== null

  return (
    <article className="answer-card" aria-labelledby={titleId}>
      {href ? (
        <Link className="answer-card__head answer-card__head--link" to={href}>
        <span className="answer-card__icon">
          <img src={firstMode.icon} alt="" width={24} height={24} />
        </span>
        <div>
          <h3 className="answer-card__title" id={titleId}>
            {journey.fromPlaceId.name} → {journey.toPlaceId.name}
          </h3>
          <p className="answer-card__meta">
            Usual{journey.startTime ? ` · ${journey.startTime}` : ''}
          </p>
        </div>
          <img className="answer-card__chevron" src={chevronRight} alt="" width={20} height={20} />
        </Link>
      ) : (
        <div className="answer-card__head">
        <span className="answer-card__icon">
          <img src={firstMode.icon} alt="" width={24} height={24} />
        </span>
        <div>
          <h3 className="answer-card__title" id={titleId}>
            {journey.fromPlaceId.name} → {journey.toPlaceId.name}
          </h3>
          <p className="answer-card__meta">
            Usual{journey.startTime ? ` · ${journey.startTime}` : ''}
          </p>
        </div>
        </div>
      )}

      <p className="answer-card__usually">Usually: {usualSummary(journey)}</p>

      <div className="answer-card__choices">
        <Button disabled={busy} onClick={onAsUsual}>
          {saving === 'usual' ? 'Saving…' : 'As usual'}
        </Button>
        <Button variant="secondary" disabled={busy} onClick={onSomethingElse}>
          Something else
        </Button>
      </div>

      <button type="button" className="answer-card__skip" disabled={busy} onClick={onSkip}>
        {saving === 'skipped' ? 'Skipping…' : 'Skip this journey'}
      </button>
    </article>
  )
}
