import { Link } from 'react-router'
import type { Journey } from '../api/journeys'
import chevronRight from '../assets/icon-chevron-right.svg'
import { modeInfo } from '../data/modes'
import { plannedSummary } from '../data/planned'
import Button from './Button'
import './AnswerCard.css'

type PlannedAnswerCardProps = {
  journey: Journey
  busy: boolean
  onAsPlanned: () => void
  onDidntTravel: () => void
}

export default function PlannedAnswerCard({
  journey,
  busy,
  onAsPlanned,
  onDidntTravel,
}: PlannedAnswerCardProps) {
  const icon = modeInfo(journey.legs[0]?.mode ?? 'walk').icon
  const titleId = `planned-${journey._id}`

  return (
    <article className="answer-card" aria-labelledby={titleId}>
      <Link className="answer-card__head answer-card__head--link" to={`/journeys/${journey._id}`}>
        <span className="answer-card__icon">
          <img src={icon} alt="" width={24} height={24} />
        </span>
        <div>
          <h3 className="answer-card__title" id={titleId}>
            {journey.fromName} → {journey.toName}
          </h3>
          <p className="answer-card__meta">
            Planned{journey.startTime ? ` · ${journey.startTime}` : ''} · How did you travel?
          </p>
        </div>
        <img className="answer-card__chevron" src={chevronRight} alt="" width={6} height={11} />
      </Link>

      <p className="answer-card__usually">Planned: {plannedSummary(journey)}</p>

      <div className="answer-card__choices">
        <Button disabled={busy} onClick={onAsPlanned}>
          {busy ? 'Saving…' : 'As planned'}
        </Button>
        <Button variant="secondary" disabled={busy} href={`/journeys/${journey._id}/edit`}>
          Change transport
        </Button>
      </div>

      <button type="button" className="answer-card__skip" disabled={busy} onClick={onDidntTravel}>
        Didn’t travel
      </button>
    </article>
  )
}