import type { UsualAnswer } from '../api/journeys'
import type { UsualJourney } from '../api/usualJourneys'
import { formatKm } from '../data/distance'
import { formatKg, journeyGrams } from '../data/emissions'
import { modeInfo } from '../data/modes'
import Button from './Button'
import './AnswerCard.css'

type AnswerCardProps = {
  journey: UsualJourney
  saving: UsualAnswer | null
  onAsUsual: () => void
  onSomethingElse: () => void
  onSkip: () => void
}

function co2Text(journey: UsualJourney) {
  const grams = journeyGrams(journey.legs)
  return grams === null ? null : `${formatKg(grams)} CO₂e`
}

function usualSummary(journey: UsualJourney) {
  const modes = journey.legs.map((leg) => modeInfo(leg.mode).label).join(' + ')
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
  onAsUsual,
  onSomethingElse,
  onSkip,
}: AnswerCardProps) {
  const firstMode = modeInfo(journey.legs[0]?.mode ?? 'walk')
  const titleId = `answer-${journey._id}`
  const busy = saving !== null

  return (
    <article className="answer-card" aria-labelledby={titleId}>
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
