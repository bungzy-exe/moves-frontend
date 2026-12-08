import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { loadCurrentUser } from '../api/auth'
import { listJourneyRange, toDateKey, type Journey } from '../api/journeys'
import {
  deleteNote,
  dismissNote,
  listNotes,
  noteToInput,
  saveNote,
  type NoteInput,
  type WeekNote,
} from '../api/notes'
import { listUsualJourneys, type UsualJourney } from '../api/usualJourneys'
import calendarIcon from '../assets/icon-tab-today.svg'
import chevronLeft from '../assets/icon-chevron-left.svg'
import chevronRight from '../assets/icon-chevron-right.svg'
import infoIcon from '../assets/icon-info.svg'
import signpost from '../assets/illustration-signpost.svg'
import AppBar from '../components/AppBar'
import Banner from '../components/Banner'
import Button from '../components/Button'
import { NoteSheet, WhySheet } from '../components/ReflectSheets'
import TabBar from '../components/TabBar'
import Toast from '../components/Toast'
import { isValidDateKey, parseDateKey } from '../data/days'
import { modeInfo } from '../data/modes'
import {
  buildWeek,
  compareWeeks,
  linkText,
  longDayList,
  MIN_DAYS,
  modeFinding,
  shortDays,
  usualFinding,
  weekdayNames,
  type Comparison,
  type ReflectWeek,
} from '../data/reflect'
import { addDays, weekRangeText, weekStartOf, weekTitle } from '../data/week'
import './ReflectPage.css'

type Data = {
  start: string
  joined: string
  usual: UsualJourney[]
  journeys: Journey[]
  noTravelDates: string[]
  notes: WeekNote[]
}

type ToastState = { message: string; undo?: () => void }

const WEEKS_BACK = 4

function mask(icon: string) {
  return { maskImage: `url("${icon}")`, WebkitMaskImage: `url("${icon}")` }
}

function routeName(usual: UsualJourney) {
  return `${usual.fromPlaceId.name} → ${usual.toPlaceId.name}`
}

function longDate(date: string) {
  const value = parseDateKey(date)
  return `${value.toLocaleDateString('en-GB', { weekday: 'short' })} ${value.getDate()} ${value.toLocaleDateString('en-GB', { month: 'short' })}`
}

function notIncludedText(week: ReflectWeek) {
  const parts: string[] = []
  if (week.notRecorded.length > 0) {
    const plural = week.notRecorded.length > 1
    parts.push(`${weekdayNames(week.notRecorded)} ${plural ? 'aren’t' : 'isn’t'} recorded, so ${plural ? 'they aren’t' : 'it isn’t'} included.`)
  }
  if (week.future.length > 0) {
    parts.push(`${weekdayNames(week.future)} ${week.future.length > 1 ? 'haven’t' : 'hasn’t'} happened yet.`)
  }
  return parts.length > 0 ? parts.join(' ') : 'Every day of this week so far is recorded.'
}

function DateLine({ dates }: { dates: string[] }) {
  return (
    <p className="reflect__dates">
      <span className="reflect__dates-icon" style={mask(calendarIcon)} aria-hidden="true" />
      {shortDays(dates)}
    </p>
  )
}

function ComparisonCard({ comparison }: { comparison: Comparison }) {
  const [view, setView] = useState<'car' | 'all'>('car')

  if (comparison.kind === 'none-yet') {
    return (
      <section className="reflect__card reflect__card--grey" aria-labelledby="compare-title">
        <h2 className="reflect__label" id="compare-title">
          Compared with earlier weeks
        </h2>
        <p className="reflect__muted">Appears after two weeks with enough recorded days.</p>
      </section>
    )
  }
  if (comparison.kind === 'needs-days') {
    const { last, current } = comparison
    return (
      <section className="reflect__card reflect__card--grey" aria-labelledby="compare-title">
        <h2 className="reflect__label" id="compare-title">
          Compared with earlier weeks
        </h2>
        <p className="reflect__body">
          Needs {MIN_DAYS} recorded days in both weeks. Last week has {last.recorded.length} of {last.elapsed.length};
          this week has {current.recorded.length} of {current.elapsed.length} so far.
        </p>
      </section>
    )
  }

  const values = comparison.weeks.map((item) => (view === 'car' ? item.car : item.all))
  const max = Math.max(1, ...values)
  const subtitle =
    view === 'car'
      ? comparison.pair
        ? `Car journeys on ${comparison.pair}, week by week`
        : 'Journeys with a car, week by week'
      : 'All recorded journeys, week by week'

  return (
    <section className="reflect__card reflect__card--grey" aria-labelledby="compare-title">
      <h2 className="reflect__card-title" id="compare-title">
        Compared with earlier weeks
      </h2>
      <div className="reflect__toggle" role="group" aria-label="Which journeys">
        <button type="button" aria-pressed={view === 'car'} onClick={() => setView('car')}>
          Car journeys
        </button>
        <button type="button" aria-pressed={view === 'all'} onClick={() => setView('all')}>
          All journeys
        </button>
      </div>
      <p className="reflect__body">{subtitle}</p>
      <ul className="reflect__bars">
        {comparison.weeks.map((item, index) => {
          const value = values[index]
          const current = index === comparison.weeks.length - 1
          return (
            <li key={item.week.start} className="reflect__bar-row">
              <span className="reflect__bar-label">{weekRangeText(item.week.start)}</span>
              <span className="reflect__bar-track">
                <span
                  className={current ? 'reflect__bar reflect__bar--current' : 'reflect__bar'}
                  style={{ width: `${Math.max(value / max, 0.04) * 100}%` }}
                />
              </span>
              <span className="reflect__bar-value">{value}</span>
              <span className="reflect__bar-days">
                {item.week.recorded.length} of {item.week.elapsed.length} days
              </span>
            </li>
          )
        })}
      </ul>
      <p className="reflect__small">Counts only, not CO₂e. Only weeks with at least {MIN_DAYS} recorded days.</p>
    </section>
  )
}

export default function ReflectPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [today] = useState(() => toDateKey(new Date()))
  const currentWeek = weekStartOf(today)
  const requested = searchParams.get('week')
  const start =
    requested && isValidDateKey(requested) && weekStartOf(requested) <= currentWeek
      ? weekStartOf(requested)
      : currentWeek

  const [email, setEmail] = useState<string | null>(null)
  const [data, setData] = useState<Data | null>(null)
  const [unreachable, setUnreachable] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [sheet, setSheet] = useState<'note' | 'why' | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  const [toast, setToast] = useState<ToastState | null>(null)

  useEffect(() => {
    let active = true
    Promise.all([
      loadCurrentUser(),
      listUsualJourneys(),
      listJourneyRange(addDays(start, -7 * WEEKS_BACK), addDays(start, 6)),
      listNotes(start),
    ]).then(([user, usual, range, notes]) => {
      if (!active) return
      if ([user.status, usual.status, range.status, notes.status].includes('logged-out')) {
        navigate('/login', { replace: true })
        return
      }
      if (user.status !== 'ok' || usual.status !== 'ok' || range.status !== 'ok' || notes.status !== 'ok') {
        setUnreachable(true)
        return
      }
      setEmail(user.user.email)
      setData({
        start,
        joined: user.user.createdAt ? toDateKey(new Date(user.user.createdAt)) : today,
        usual: usual.usualJourneys,
        journeys: range.journeys,
        noTravelDates: range.noTravelDates,
        notes: notes.notes,
      })
    })
    return () => {
      active = false
    }
  }, [start, today, navigate, attempt])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), toast.undo ? 8000 : 4000)
    return () => clearTimeout(timer)
  }, [toast])

  function retry() {
    setUnreachable(false)
    setData(null)
    setAttempt((value) => value + 1)
  }

  function replaceNote(weekStart: string, note: WeekNote | null) {
    setData((current) => {
      if (!current) return current
      const others = current.notes.filter((item) => item.weekStart !== weekStart)
      return { ...current, notes: note ? [note, ...others] : others }
    })
  }

  async function restore(weekStart: string, previous: WeekNote | undefined) {
    setToast(null)
    if (!previous) {
      const status = await deleteNote(weekStart)
      if (status === 'ok') replaceNote(weekStart, null)
      else setToast({ message: 'Couldn’t undo. Check your connection and try again.' })
      return
    }
    const result = previous.dismissed ? await dismissNote(weekStart) : await saveNote(weekStart, noteToInput(previous))
    if (result.status === 'ok') replaceNote(weekStart, result.note)
    else setToast({ message: 'Couldn’t undo. Check your connection and try again.' })
  }

  async function handleSave(input: NoteInput) {
    const previous = data?.notes.find((item) => item.weekStart === start)
    setSaving(true)
    setSaveFailed(false)
    const result = await saveNote(start, input)
    setSaving(false)
    if (result.status === 'logged-out') {
      navigate('/login', { replace: true })
      return
    }
    if (result.status !== 'ok') {
      setSaveFailed(true)
      return
    }
    replaceNote(start, result.note)
    setSheet(null)
    setToast({ message: 'Note saved', undo: () => restore(start, previous) })
  }

  async function handleNotThisWeek() {
    const previous = data?.notes.find((item) => item.weekStart === start)
    const result = await dismissNote(start)
    if (result.status === 'logged-out') {
      navigate('/login', { replace: true })
      return
    }
    if (result.status !== 'ok') {
      setToast({ message: 'Couldn’t save. Check your connection and try again.' })
      return
    }
    replaceNote(start, result.note)
    setSheet(null)
    setToast({ message: 'No note this week', undo: () => restore(start, previous) })
  }

  const ready = data !== null && data.start === start
  const weeks = ready
    ? Array.from({ length: WEEKS_BACK + 1 }, (_, index) =>
        buildWeek(addDays(start, -7 * (WEEKS_BACK - index)), today, data.joined, data.journeys, data.noTravelDates),
      )
    : []
  const week = weeks[weeks.length - 1]
  const firstWeekStart = ready ? weekStartOf(data.joined) : currentWeek
  const firstWeek = ready && data.joined >= start
  const nothingYet = ready && data.journeys.length === 0 && data.noTravelDates.length === 0
  const usual = ready && week ? usualFinding(week, data.usual) : null
  const mode = ready && week ? modeFinding(week) : null
  const comparison = ready ? compareWeeks(weeks) : null
  const enough = week ? week.recorded.length >= MIN_DAYS : false
  const thisNote = ready ? data.notes.find((item) => item.weekStart === start) : undefined
  const earlierNotes = ready
    ? data.notes.filter((item) => item.weekStart < start && !item.dismissed && (item.text || item.reasons.length > 0))
    : []
  const carPair = comparison?.kind === 'bars' ? comparison.pair : null
  const noteDays = week ? week.elapsed.map((date) => ({ date, recorded: week.recorded.includes(date) })) : []

  return (
    <div className="reflect">
      <AppBar email={email} />

      <main className="reflect__content">
        <h1 className="reflect__title">Reflect</h1>

        <nav className="reflect__nav" aria-label="Week">
          <button
            type="button"
            className="reflect__icon-button"
            aria-label="Previous week"
            disabled={start <= firstWeekStart}
            onClick={() => setSearchParams({ week: addDays(start, -7) })}
          >
            <span className="reflect__nav-icon" style={mask(chevronLeft)} aria-hidden="true" />
          </button>
          <p className="reflect__nav-title" aria-live="polite">
            {weekTitle(start, today)}
          </p>
          <button
            type="button"
            className="reflect__icon-button"
            aria-label="Next week"
            disabled={start >= currentWeek}
            onClick={() => setSearchParams(addDays(start, 7) === currentWeek ? {} : { week: addDays(start, 7) })}
          >
            <span className="reflect__nav-icon" style={mask(chevronRight)} aria-hidden="true" />
          </button>
        </nav>

        {unreachable && (
          <>
            <Banner title="Can’t reach your journal" body="Nothing is lost. Check your connection and try again." />
            <div>
              <Button variant="secondary" size="small" onClick={retry}>
                Try again
              </Button>
            </div>
          </>
        )}

        {!unreachable && !ready && (
          <div className="reflect__loading" aria-busy="true" aria-label="Loading your week">
            {[0, 1, 2].map((item) => (
              <div key={item} className="reflect__skeleton" aria-hidden="true">
                <span className="reflect__bone reflect__bone--short" />
                <span className="reflect__bone reflect__bone--title" />
                <span className="reflect__bone reflect__bone--line" />
                <span className="reflect__bone reflect__bone--mid" />
                <span className="reflect__bone reflect__bone--button" />
              </div>
            ))}
          </div>
        )}

        {!unreachable && ready && week && comparison && (
          <>
            {nothingYet ? (
              <section className="reflect__card reflect__card--green" aria-labelledby="noticed-title">
                <h2 className="reflect__label">Noticed this week</h2>
                <p className="reflect__headline" id="noticed-title">
                  Nothing to notice yet.
                </p>
                <p className="reflect__body">
                  Reflect looks at the journeys you record. Once there are a few recorded days, what stands out
                  appears here. Nothing is needed from you now.
                </p>
              </section>
            ) : firstWeek && !enough ? (
              <section className="reflect__card reflect__card--green" aria-labelledby="noticed-title">
                <div className="reflect__label-row">
                  <h2 className="reflect__label">Your first week</h2>
                  <span className="reflect__based">
                    Based on {week.recorded.length} recorded {week.recorded.length === 1 ? 'day' : 'days'}
                  </span>
                </div>
                <p className="reflect__headline" id="noticed-title">
                  Welcome to your first week.
                </p>
                <p className="reflect__body">
                  Your journal started on {longDate(data.joined)}. Reflect looks for patterns from {MIN_DAYS} recorded
                  days.{week.recorded.length > 0 ? ` So far: ${longDayList(week.recorded)}.` : ''}
                </p>
              </section>
            ) : !enough ? (
              <section className="reflect__card reflect__card--green" aria-labelledby="noticed-title">
                <div className="reflect__label-row">
                  <h2 className="reflect__label">Noticed this week</h2>
                  <span className="reflect__based">
                    Based on {week.recorded.length} recorded {week.recorded.length === 1 ? 'day' : 'days'}
                  </span>
                </div>
                <p className="reflect__headline" id="noticed-title">
                  Not enough recorded days yet to notice a pattern.
                </p>
                <p className="reflect__body">
                  Moves looks for patterns from {MIN_DAYS} recorded days in a week (provisional).
                  {week.recorded.length > 0 ? ` So far: ${longDayList(week.recorded)}.` : ''}
                  {week.notRecorded.length > 0 ? ` ${longDayList(week.notRecorded)} ${week.notRecorded.length > 1 ? 'aren’t' : 'isn’t'} recorded yet.` : ''}
                </p>
                <p className="reflect__small">No numbers are shown until there is enough to compare.</p>
              </section>
            ) : usual || mode ? (
              <>
                <section className="reflect__card reflect__card--green reflect__noticed" aria-labelledby="noticed-title">
                  <img className="reflect__signpost" src={signpost} alt="" width={90} height={150} />
                  <div className="reflect__label-row reflect__label-row--start">
                    <h2 className="reflect__label">Noticed this week</h2>
                    <button
                      type="button"
                      className="reflect__info"
                      aria-label="Why Moves noticed this"
                      onClick={() => setSheet('why')}
                    >
                      <span className="reflect__info-icon" style={mask(infoIcon)} aria-hidden="true" />
                    </button>
                  </div>
                  {usual ? (
                    <>
                      <p className="reflect__big" id="noticed-title">
                        <strong>
                          {usual.changed.length} of {usual.of}
                        </strong>
                        <span>days went differently</span>
                      </p>
                      <p className="reflect__statement">Your usual journey {routeName(usual.usual)} went differently.</p>
                      <DateLine dates={usual.changed} />
                    </>
                  ) : mode ? (
                    <>
                      <p className="reflect__big" id="noticed-title">
                        <strong>
                          {mode.days.length} of {week.recorded.length}
                        </strong>
                        <span>days with a {modeInfo(mode.mode).label.toLowerCase()}</span>
                      </p>
                      <p className="reflect__statement">
                        A {modeInfo(mode.mode).label.toLowerCase()} was part of your journeys on every recorded day.
                      </p>
                      <DateLine dates={mode.days} />
                    </>
                  ) : null}
                </section>
                {usual && mode && (
                  <section className="reflect__card reflect__card--blue reflect__mode" aria-label="Transport on every day">
                    <span className="reflect__mode-icon">
                      <img src={modeInfo(mode.mode).icon} alt="" width={32} height={32} />
                    </span>
                    <div>
                      <p className="reflect__statement">
                        A {modeInfo(mode.mode).label.toLowerCase()} was part of your journeys on all {mode.days.length}{' '}
                        recorded days.
                      </p>
                      <DateLine dates={mode.days} />
                    </div>
                  </section>
                )}
              </>
            ) : (
              <section className="reflect__card reflect__card--green" aria-labelledby="noticed-title">
                <div className="reflect__label-row">
                  <h2 className="reflect__label">Noticed this week</h2>
                  <span className="reflect__based">Based on {week.recorded.length} recorded days</span>
                </div>
                <p className="reflect__headline" id="noticed-title">
                  Nothing stands out this week.
                </p>
                <p className="reflect__body">
                  Your usual journeys went as usual on the days you recorded. That is a result too.
                </p>
              </section>
            )}

            {enough && week.notRecorded.length > 0 && (
              <p className="reflect__footnote">{notIncludedText({ ...week, future: [] })}</p>
            )}

            {firstWeek && !enough && !nothingYet ? (
              <section className="reflect__card reflect__card--grey">
                <h2 className="reflect__label">Earlier weeks</h2>
                <p className="reflect__muted">None yet. Your first week starts here.</p>
              </section>
            ) : (
              <ComparisonCard key={start} comparison={comparison} />
            )}

            {!nothingYet && (
              <section className="reflect__card reflect__card--green" aria-labelledby="note-title">
                <h2 className="reflect__label">Your note for this week</h2>
                {thisNote && !thisNote.dismissed ? (
                  <>
                    {thisNote.reasons.length > 0 && (
                      <ul className="reflect__reasons">
                        {thisNote.reasons.map((reason) => (
                          <li key={reason}>{reason}</li>
                        ))}
                      </ul>
                    )}
                    {thisNote.text ? (
                      <p className="reflect__note-text" id="note-title">
                        “{thisNote.text}”
                      </p>
                    ) : (
                      <p className="reflect__body" id="note-title">
                        No words added.
                      </p>
                    )}
                    <p className="reflect__small">
                      Linked to: {linkText(noteToInput(thisNote).link, week.journeys)}
                    </p>
                    <div>
                      <Button variant="secondary" size="small" onClick={() => setSheet('note')}>
                        Edit note
                      </Button>
                    </div>
                  </>
                ) : thisNote?.dismissed ? (
                  <>
                    <p className="reflect__body" id="note-title">
                      No note this week. That’s fine.
                    </p>
                    <div>
                      <Button variant="secondary" size="small" onClick={() => setSheet('note')}>
                        Add a note anyway
                      </Button>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="reflect__question" id="note-title">
                      Anything you want to remember about this week?
                    </p>
                    <p className="reflect__muted">
                      {enough ? 'Optional. Any answer is fine, or none.' : 'Optional. You can add a note any time, or skip it.'}
                    </p>
                    <div className="reflect__note-actions">
                      <Button variant="secondary" onClick={() => setSheet('note')}>
                        Add a note
                      </Button>
                      <button type="button" className="reflect__text-button" onClick={handleNotThisWeek}>
                        Not this week
                      </button>
                    </div>
                  </>
                )}
              </section>
            )}

            {enough && carPair && (
              <section className="reflect__card reflect__card--grey">
                <h2 className="reflect__label">Public transport · a journey you repeat</h2>
                <p className="reflect__body">
                  No public transport option to show for {carPair} yet. Moves only shows one when a verified timetable
                  is available.
                </p>
              </section>
            )}

            {(!firstWeek || nothingYet) && (
              <section className="reflect__card reflect__card--grey" aria-labelledby="earlier-notes">
                <h2 className="reflect__label" id="earlier-notes">
                  Earlier weeks, in your words
                </h2>
                {earlierNotes.length === 0 ? (
                  <p className="reflect__muted">
                    {nothingYet
                      ? 'No notes yet. You can add one once you have recorded a week.'
                      : 'No notes from earlier weeks yet.'}
                  </p>
                ) : (
                  <ul className="reflect__earlier">
                    {earlierNotes.map((note) => (
                      <li key={note._id}>
                        <p className="reflect__earlier-week">{weekRangeText(note.weekStart)}</p>
                        {note.reasons.length > 0 && <p className="reflect__small">{note.reasons.join(' · ')}</p>}
                        {note.text && <p className="reflect__note-text">“{note.text}”</p>}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}

            {nothingYet && (
              <div>
                <Button href="/journeys/new">Record a journey</Button>
              </div>
            )}
          </>
        )}
      </main>

      {sheet === 'note' && week && (
        <NoteSheet
          weekStart={start}
          question={usual ? 'What made those days different?' : 'Anything you want to remember?'}
          initial={
            thisNote && !thisNote.dismissed ? noteToInput(thisNote) : { reasons: [], text: '', link: { kind: 'week' } }
          }
          journeys={week.journeys}
          days={noteDays}
          saving={saving}
          failed={saveFailed}
          onSave={handleSave}
          onNotThisWeek={handleNotThisWeek}
          onClose={() => {
            setSheet(null)
            setSaveFailed(false)
          }}
        />
      )}

      {sheet === 'why' && week && (
        <WhySheet
          recordedCount={week.recorded.length}
          usualName={usual ? routeName(usual.usual) : null}
          modeLabel={mode ? modeInfo(mode.mode).label : null}
          notIncluded={notIncludedText(week)}
          onClose={() => setSheet(null)}
        />
      )}

      {toast && (
        <Toast message={toast.message} actionLabel={toast.undo ? 'Undo' : undefined} onAction={toast.undo} />
      )}

      <TabBar />
    </div>
  )
}
