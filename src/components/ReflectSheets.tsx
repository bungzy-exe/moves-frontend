import { useState } from 'react'
import type { Journey } from '../api/journeys'
import { NOTE_REASONS, type NoteInput, type NoteLink, type NoteReason } from '../api/notes'
import { parseDateKey } from '../data/days'
import { linkText, tripKind } from '../data/reflect'
import { weekRangeText } from '../data/week'
import BottomSheet from './BottomSheet'
import Button from './Button'
import Chip from './Chip'
import './ReflectSheets.css'

function dayShort(date: string) {
  const value = parseDateKey(date)
  return `${value.toLocaleDateString('en-GB', { weekday: 'short' })} ${value.getDate()}`
}

type NoteSheetProps = {
  weekStart: string
  question: string
  initial: NoteInput
  journeys: Journey[]
  days: { date: string; recorded: boolean }[]
  saving: boolean
  failed: boolean
  onSave: (note: NoteInput) => void
  onNotThisWeek: () => void
  onClose: () => void
}

export function NoteSheet({
  weekStart,
  question,
  initial,
  journeys,
  days,
  saving,
  failed,
  onSave,
  onNotThisWeek,
  onClose,
}: NoteSheetProps) {
  const [reasons, setReasons] = useState<NoteReason[]>(initial.reasons)
  const [text, setText] = useState(initial.text)
  const [link, setLink] = useState<NoteLink>(initial.link)
  const [picking, setPicking] = useState<'day' | 'trip' | null>(null)

  function toggle(reason: NoteReason) {
    setReasons((current) =>
      current.includes(reason) ? current.filter((item) => item !== reason) : [...current, reason],
    )
  }

  if (picking) {
    return (
      <LinkSheet
        focus={picking}
        days={days}
        journeys={journeys}
        onPick={(picked) => {
          setLink(picked)
          setPicking(null)
        }}
        onClose={() => setPicking(null)}
      />
    )
  }

  return (
    <BottomSheet title={`Note · ${weekRangeText(weekStart)}`} open onClose={onClose}>
      <div className="note-sheet">
        <div>
          <h3 className="note-sheet__question">{question}</h3>
          <p className="note-sheet__hint">Optional. Pick any that fit, write a few words, or leave it.</p>
        </div>
        <div className="note-sheet__chips" role="group" aria-label="What made the difference">
          {NOTE_REASONS.map((reason) => (
            <Chip key={reason} label={reason} selected={reasons.includes(reason)} onClick={() => toggle(reason)} />
          ))}
        </div>

        <div className="note-sheet__link">
          <p className="note-sheet__label" id="note-link-label">
            Link this note to (optional)
          </p>
          <div className="note-sheet__chips" role="group" aria-labelledby="note-link-label">
            <Chip label="Whole week" selected={link.kind === 'week'} onClick={() => setLink({ kind: 'week' })} />
            <Chip label="A day" selected={link.kind === 'day'} onClick={() => setPicking('day')} />
            <Chip label="A trip" selected={link.kind === 'trip'} onClick={() => setPicking('trip')} />
          </div>
          {link.kind !== 'week' && <p className="note-sheet__linked">{linkText(link, journeys)}</p>}
        </div>

        <div className="note-sheet__field">
          <div className="note-sheet__field-head">
            <label className="note-sheet__label note-sheet__label--strong" htmlFor="week-note-text">
              Note
            </label>
            <span className="note-sheet__label">Optional</span>
          </div>
          <textarea
            id="week-note-text"
            className="note-sheet__textarea"
            rows={3}
            maxLength={500}
            value={text}
            aria-describedby="week-note-help"
            onChange={(event) => setText(event.target.value)}
          />
          <p className="note-sheet__help" id="week-note-help">
            Only you can see your notes. Please don’t write names or health details.
          </p>
        </div>

        {failed && <p className="note-sheet__error">Couldn’t save your note. Check your connection and try again.</p>}

        <div className="note-sheet__actions">
          <Button disabled={saving} onClick={() => onSave({ reasons, text: text.trim(), link })}>
            {saving ? 'Saving…' : 'Save'}
          </Button>
          <button type="button" className="note-sheet__secondary" disabled={saving} onClick={onNotThisWeek}>
            Not this week
          </button>
        </div>
      </div>
    </BottomSheet>
  )
}

type LinkSheetProps = {
  focus: 'day' | 'trip'
  days: { date: string; recorded: boolean }[]
  journeys: Journey[]
  onPick: (link: NoteLink) => void
  onClose: () => void
}

function LinkSheet({ focus, days, journeys, onPick, onClose }: LinkSheetProps) {
  const travelled = journeys.filter((journey) => journey.source !== 'skipped')
  const different = travelled.filter((journey) => journey.source !== 'usual')
  const trips = different.length > 0 ? different : travelled
  const unrecorded = days.filter((day) => !day.recorded)

  return (
    <BottomSheet title="Link note to…" open onClose={onClose}>
      <div className="note-sheet">
        <div className={focus === 'day' ? 'note-sheet__group note-sheet__group--first' : 'note-sheet__group'}>
          <p className="note-sheet__label">Days this week</p>
          <div className="note-sheet__chips">
            {days.map((day) => (
              <Chip
                key={day.date}
                label={`${dayShort(day.date)}${day.recorded ? '' : ' · not recorded'}`}
                selected={false}
                onClick={() => onPick({ kind: 'day', date: day.date })}
              />
            ))}
          </div>
        </div>
        <div className="note-sheet__group">
          <p className="note-sheet__label">Trips this week</p>
          {trips.length === 0 ? (
            <p className="note-sheet__hint">No trips recorded this week yet.</p>
          ) : (
            <ul className="note-sheet__trips">
              {trips.map((trip) => (
                <li key={trip._id}>
                  <button type="button" className="note-sheet__trip" onClick={() => onPick({ kind: 'trip', journeyId: trip._id })}>
                    <span className="note-sheet__trip-title">
                      {dayShort(trip.date)}
                      {trip.startTime ? ` · ${trip.startTime}` : ''}
                    </span>
                    <span className="note-sheet__trip-sub">
                      {trip.fromName} → {trip.toName} · {tripKind(trip)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        {unrecorded.length > 0 && (
          <p className="note-sheet__hint">
            {unrecorded.length === 1
              ? `${parseDateKey(unrecorded[0].date).toLocaleDateString('en-GB', { weekday: 'long' })} isn’t recorded, so no trips are listed for it.`
              : 'Days that aren’t recorded have no trips to list.'}{' '}
            Choose Whole week to leave the note unlinked.
          </p>
        )}
      </div>
    </BottomSheet>
  )
}

type WhySheetProps = {
  recordedCount: number
  usualName: string | null
  modeLabel: string | null
  notIncluded: string
  onClose: () => void
}

export function WhySheet({ recordedCount, usualName, modeLabel, notIncluded, onClose }: WhySheetProps) {
  return (
    <BottomSheet title="Why Moves noticed this" open onClose={onClose}>
      <div className="why-sheet">
        <p className="note-sheet__hint">
          Based on {recordedCount} recorded {recordedCount === 1 ? 'day' : 'days'}
        </p>
        <section>
          <h3 className="why-sheet__title">{usualName ? 'The usual journey' : 'Usual journeys'}</h3>
          <p className="why-sheet__text">Noticed when a usual journey changes on 2 or more recorded days.</p>
        </section>
        <section>
          <h3 className="why-sheet__title">{modeLabel ? `The ${modeLabel.toLowerCase()}` : 'One kind of transport'}</h3>
          <p className="why-sheet__text">
            Noticed when one kind of transport appears on every recorded day, from 4 days on.
          </p>
        </section>
        <section>
          <h3 className="why-sheet__title">Comparing weeks</h3>
          <p className="why-sheet__text">Counts only. Compared when both weeks have at least 4 recorded days (provisional).</p>
        </section>
        <section>
          <h3 className="why-sheet__title">What isn’t included</h3>
          <p className="why-sheet__text">{notIncluded}</p>
        </section>
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      </div>
    </BottomSheet>
  )
}
