import { Link } from 'react-router'
import type { Journey } from '../api/journeys'
import chevronRight from '../assets/icon-chevron-right.svg'
import { formatKm, journeyDistance } from '../data/distance'
import { formatKg, journeyGrams } from '../data/emissions'
import { modeInfo, type Mode } from '../data/modes'
import './RecordedJourneyRow.css'

type RecordedJourneyRowProps = {
  journey: Journey
  modes?: Mode[]
  href?: string
  linkState?: unknown
}

const SOURCE_LABELS: Record<Journey['source'], string | null> = {
  added: 'Added',
  usual: null,
  changed: 'Changed',
  skipped: 'Skipped',
}

export default function RecordedJourneyRow({ journey, modes, href, linkState }: RecordedJourneyRowProps) {
  const skipped = journey.source === 'skipped'
  const distance = skipped ? null : journeyDistance(journey)
  const details = [
    skipped ? null : distance === null ? 'Distance unknown' : formatKm(distance),
    journey.asPlanned && journey.source !== 'changed' ? 'As planned' : SOURCE_LABELS[journey.source],
  ].filter(
    Boolean,
  )
  const grams = skipped ? undefined : journeyGrams(journey.legs)
  const shownModes = (modes ?? journey.legs.map((leg) => leg.mode)).map(modeInfo)

  const tone = journey.asPlanned && journey.source !== 'changed' ? 'usual' : journey.source
  const className = `recorded-row recorded-row--${tone}${href ? ' recorded-row--link' : ''}`
  const content = (
    <>
      <span className="recorded-row__time">{journey.startTime ?? ''}</span>
      <div className="recorded-row__text">
        <p className="recorded-row__title">
          {journey.fromName} → {journey.toName}
        </p>
        <p className="recorded-row__detail">
          <span
            className="recorded-row__modes"
            aria-label={shownModes.map((mode) => mode.label).join(', ')}
          >
            {shownModes.map((mode, index) => (
              <img key={index} src={mode.icon} alt="" width={16} height={16} />
            ))}
          </span>
          <span className="recorded-row__facts">{details.join(' · ')}</span>
        </p>
      </div>
      {grams !== undefined && (
        <span
          className={grams === null ? 'recorded-row__kg recorded-row__kg--missing' : 'recorded-row__kg'}
        >
          {grams === null ? 'not included' : formatKg(grams)}
        </span>
      )}
      {href && <img src={chevronRight} alt="" width={6} height={11} />}
    </>
  )

  if (href) {
    return (
      <Link className={className} to={href} state={linkState}>
        {content}
      </Link>
    )
  }

  return <div className={className}>{content}</div>
}
