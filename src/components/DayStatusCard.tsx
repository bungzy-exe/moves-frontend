import Button from './Button'
import './DayStatusCard.css'

type DayStatusCardProps = {
  noTravel: boolean
  skippedCount: number
  busy: boolean
  onDidntTravel: () => void
  onUndo: () => void
}

function skippedSentence(count: number) {
  if (count === 0) return ''
  if (count === 1) return 'Your usual journey is skipped for today. '
  return `Your ${count} usual journeys are skipped for today. `
}

export default function DayStatusCard({
  noTravel,
  skippedCount,
  busy,
  onDidntTravel,
  onUndo,
}: DayStatusCardProps) {
  if (noTravel) {
    return (
      <section className="day-status day-status--no-travel" aria-labelledby="day-status-title">
        <span className="day-status__badge day-status__badge--solid">
          <span className="day-status__dash" aria-hidden="true" />
          No journeys
        </span>
        <h2 className="day-status__title" id="day-status-title">
          You didn’t travel today
        </h2>
        <p className="day-status__body">
          {skippedSentence(skippedCount)}Today counts as “no journeys”, not as missing. If you did
          travel, use Add journey or Undo.
        </p>
        <div>
          <Button variant="secondary" size="small" disabled={busy} onClick={onUndo}>
            {busy ? 'Undoing…' : 'Undo'}
          </Button>
        </div>
      </section>
    )
  }

  return (
    <section className="day-status" aria-labelledby="day-status-title">
      <span className="day-status__badge">Not recorded</span>
      <h2 className="day-status__title" id="day-status-title">
        Nothing recorded for today yet
      </h2>
      <p className="day-status__body">
        Today stays “not recorded” until you add a journey or tell us you didn’t travel. It never
        counts as zero.
      </p>
      <div>
        <Button variant="secondary" size="small" disabled={busy} onClick={onDidntTravel}>
          {busy ? 'Saving…' : 'I didn’t travel today'}
        </Button>
      </div>
    </section>
  )
}
