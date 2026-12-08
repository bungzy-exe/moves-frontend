import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { loadCurrentUser } from '../api/auth'
import { listJourneyRange, toDateKey, type Journey } from '../api/journeys'
import { listUsualJourneys, type UsualJourney } from '../api/usualJourneys'
import chevronLeft from '../assets/icon-chevron-left.svg'
import chevronRight from '../assets/icon-chevron-right.svg'
import clockIcon from '../assets/icon-clock.svg'
import closeIcon from '../assets/icon-close.svg'
import infoIcon from '../assets/icon-info.svg'
import leafIcon from '../assets/icon-leaf.svg'
import placeIcon from '../assets/icon-place.svg'
import AppBar from '../components/AppBar'
import Banner from '../components/Banner'
import Button from '../components/Button'
import RecordedJourneyRow from '../components/RecordedJourneyRow'
import TabBar from '../components/TabBar'
import { WeekCalculationSheet, WeekCarSheet } from '../components/WeekSheets'
import { formatDayTitle, isValidDateKey, parseDateKey } from '../data/days'
import { EMISSION_SOURCE, GRAMS_PER_KM, legGrams } from '../data/emissions'
import { formatNumber, MODE_COLORS } from '../data/legs'
import { comparisonTitle } from '../data/methods'
import { MODES, modeInfo, type Mode } from '../data/modes'
import {
  addDays,
  formatDuration,
  summariseWeek,
  weekKg,
  weekStartOf,
  weekTitle,
  type WeekDay,
  type WeekSummary,
} from '../data/week'
import './ReviewPage.css'

type Loaded = { journeys: Journey[]; noTravelDates: string[]; start: string }

const LEGEND = [
  { key: 'recorded', label: 'Recorded' },
  { key: 'missing', label: 'Something missing' },
  { key: 'not-recorded', label: 'Not recorded' },
  { key: 'today', label: 'Today' },
  { key: 'future', label: 'Future day' },
]

function mask(icon: string) {
  return { maskImage: `url("${icon}")`, WebkitMaskImage: `url("${icon}")` }
}

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? '' : 's'}`
}

function dayLabel(day: WeekDay) {
  switch (day.status) {
    case 'future':
      return 'Later'
    case 'before':
      return 'Before joining'
    case 'not-recorded':
      return 'Not logged'
    case 'no-estimate':
      return 'No estimate'
    case 'no-travel':
      return '0 kg'
    case 'today':
      return day.travelled.length === 0 ? 'No entry' : `${weekKg(day.grams)} kg`
    default:
      return `${weekKg(day.grams)} kg`
  }
}

function durationText(minutes: number) {
  const parts = formatDuration(minutes)
  return `${parts.value} ${parts.unit}`
}

function dayFacts(day: WeekDay, soFar: boolean) {
  const facts = [
    `${plural(day.travelled.length, 'journey')}${soFar ? ' so far' : ''}`,
    day.km > 0 ? `${formatNumber(day.km)} km` : null,
    day.minutes > 0 ? durationText(day.minutes) : null,
    day.legsWithoutDistance > 0 ? `${plural(day.legsWithoutDistance, 'transport')} not included` : null,
    day.hasTram ? 'tram factor provisional' : null,
  ]
  return facts.filter(Boolean).join(' · ')
}

function WeekStrip({
  week,
  selected,
  onSelect,
}: {
  week: WeekSummary
  selected: string | null
  onSelect: (date: string) => void
}) {
  return (
    <section className="review__week" aria-label="Days of this week">
      <div className="review__days">
        {week.days.map((day) => {
          const date = parseDateKey(day.date)
          const name = date.toLocaleDateString('en-GB', { weekday: 'short' })
          const clickable = day.status !== 'future' && day.status !== 'before'
          const className = [
            'review__day-box',
            `review__day-box--${day.status}`,
            selected === day.date ? 'review__day-box--selected' : '',
          ].join(' ')
          const content = (
            <>
              <span className="review__day-number">{date.getDate()}</span>
              {day.status !== 'today' && <span className={`review__day-mark review__day-mark--${day.status}`} aria-hidden="true" />}
            </>
          )
          return (
            <div key={day.date} className="review__day">
              <span className="review__day-name">{name}</span>
              {clickable ? (
                <button
                  type="button"
                  className={className}
                  aria-pressed={selected === day.date}
                  aria-label={`${formatDayTitle(day.date)}, ${dayLabel(day)}`}
                  onClick={() => onSelect(day.date)}
                >
                  {content}
                </button>
              ) : (
                <span className={className} aria-label={`${formatDayTitle(day.date)}, ${dayLabel(day)}`}>
                  {content}
                </span>
              )}
              <span className="review__day-label">{dayLabel(day)}</span>
              {day.status === 'today' && <span className="review__today-chip">Today</span>}
            </div>
          )
        })}
      </div>
      <ul className="review__legend" aria-label="Legend">
        {LEGEND.map((item) => (
          <li key={item.key}>
            <span className={`review__legend-dot review__legend-dot--${item.key}`} aria-hidden="true" />
            {item.label}
          </li>
        ))}
      </ul>
    </section>
  )
}

function DayPanel({ day, onClose }: { day: WeekDay; onClose: () => void }) {
  const isToday = day.status === 'today'
  const title = `${parseDateKey(day.date).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  })}${isToday ? ' · today' : ''}`
  const backTo = `/review?week=${weekStartOf(day.date)}&day=${day.date}`

  let body = null
  if (day.status === 'not-recorded') {
    body = (
      <>
        <p className="review__panel-state">Not recorded</p>
        <p className="review__panel-text">
          No journeys were entered for this day. It isn’t included, and it doesn’t count as zero.
        </p>
        <div>
          <Button variant="secondary" size="small" href={`/days/${day.date}`}>
            Record this day
          </Button>
        </div>
      </>
    )
  } else if (day.status === 'no-travel') {
    body = (
      <>
        <p className="review__panel-state">No journeys</p>
        <p className="review__panel-text">You said you didn’t travel. This day counts as recorded: 0 kg CO₂e.</p>
      </>
    )
  } else if (day.status === 'no-estimate') {
    body = (
      <>
        <p className="review__panel-state">Not estimated</p>
        <p className="review__panel-text">
          {dayFacts(day, false)} · distance unknown, so this day isn’t included in the week.
        </p>
      </>
    )
  } else if (isToday && day.travelled.length === 0) {
    body = (
      <>
        <p className="review__panel-state">Nothing recorded yet</p>
        <p className="review__panel-text">Journeys you record today show up here.</p>
      </>
    )
  } else {
    body = (
      <>
        <p className="review__panel-total">
          <strong>{weekKg(day.grams)}</strong> kg CO₂e
          {isToday ? ' so far' : ''}
          {day.legsWithoutDistance > 0 ? ` · excludes ${plural(day.legsWithoutDistance, 'transport')}` : ''}
        </p>
        <p className="review__panel-text">{dayFacts(day, isToday)}</p>
      </>
    )
  }

  return (
    <section className="review__panel" aria-labelledby="review-panel-title">
      <div className="review__panel-head">
        <h2 className="review__panel-title" id="review-panel-title">
          {title}
        </h2>
        <button type="button" className="review__icon-button" aria-label="Close day" onClick={onClose}>
          <img src={closeIcon} alt="" width={24} height={24} />
        </button>
      </div>
      {body}
      {day.openUsual > 0 && day.status !== 'not-recorded' && (
        <div className="review__panel-open">
          <p className="review__panel-text">
            {plural(day.openUsual, 'usual journey')} not answered for this day.
          </p>
          <div>
            <Button variant="secondary" size="small" href={`/days/${day.date}`}>
              Answer them
            </Button>
          </div>
        </div>
      )}
      {day.travelled.length > 0 && (
        <ul className="review__rows">
          {day.travelled.map((journey) => (
            <li key={journey._id}>
              <RecordedJourneyRow journey={journey} href={`/journeys/${journey._id}`} linkState={{ backTo }} />
            </li>
          ))}
        </ul>
      )}
      {isToday && (
        <Link className="review__panel-link" to="/today">
          Open Today
          <img src={chevronRight} alt="" width={20} height={20} />
        </Link>
      )}
    </section>
  )
}

function TransportMix({ week }: { week: WeekSummary }) {
  const totals = new Map<Mode, { km: number; grams: number; unknown: number }>()
  for (const journey of week.travelled) {
    for (const leg of journey.legs) {
      const entry = totals.get(leg.mode) ?? { km: 0, grams: 0, unknown: 0 }
      if (leg.distanceKm === null) entry.unknown += 1
      else entry.km += leg.distanceKm
      entry.grams += legGrams(leg) ?? 0
      totals.set(leg.mode, entry)
    }
  }
  const rows = MODES.map((item) => item.id)
    .filter((mode) => totals.has(mode))
    .map((mode) => ({ mode, ...(totals.get(mode) as { km: number; grams: number; unknown: number }) }))
  const allKm = rows.reduce((sum, row) => sum + row.km, 0)
  if (rows.length === 0) return null

  return (
    <section className="review__mix" aria-labelledby="mix-title">
      <h2 className="review__card-title" id="mix-title">
        Your transport mix
      </h2>
      {allKm > 0 && (
        <div className="review__mix-bar" aria-hidden="true">
          {rows
            .filter((row) => row.km > 0)
            .map((row) => (
              <span key={row.mode} style={{ flexGrow: row.km, background: MODE_COLORS[row.mode] }} />
            ))}
        </div>
      )}
      <p className="review__mix-note">By distance. The bar shows km, not CO₂e.</p>
      <ul className="review__mix-rows">
        {rows.map((row) => {
          const info = modeInfo(row.mode)
          const share = allKm > 0 ? Math.round((row.km / allKm) * 100) : 0
          const zero = GRAMS_PER_KM[row.mode] === 0
          return (
            <li key={row.mode} className="review__mix-row">
              <span className="review__mix-swatch" style={{ background: MODE_COLORS[row.mode] }} aria-hidden="true" />
              <img src={info.icon} alt="" width={20} height={20} />
              <span className="review__mix-label">
                {info.label}
                <span className="review__mix-detail">
                  {row.km > 0 ? `${formatNumber(row.km)} km · ${share}%` : 'distance unknown'}
                  {row.unknown > 0 && row.km > 0 ? ` · ${row.unknown} without distance` : ''}
                </span>
              </span>
              <span className="review__mix-kg">{zero ? '0 kg' : `${weekKg(row.grams)} kg`}</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export default function ReviewPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [today] = useState(() => toDateKey(new Date()))
  const currentWeek = weekStartOf(today)
  const requestedWeek = searchParams.get('week')
  const start =
    requestedWeek && isValidDateKey(requestedWeek) && weekStartOf(requestedWeek) <= currentWeek
      ? weekStartOf(requestedWeek)
      : currentWeek
  const requestedDay = searchParams.get('day')
  const selected =
    requestedDay && isValidDateKey(requestedDay) && weekStartOf(requestedDay) === start ? requestedDay : null

  const [email, setEmail] = useState<string | null>(null)
  const [joined, setJoined] = useState<string | null>(null)
  const [usual, setUsual] = useState<UsualJourney[] | null>(null)
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [unreachable, setUnreachable] = useState(false)
  const [sheet, setSheet] = useState<'car' | 'calc' | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    Promise.all([loadCurrentUser(), listUsualJourneys()]).then(([user, usualResult]) => {
      if (!active) return
      if (user.status === 'logged-out' || usualResult.status === 'logged-out') {
        navigate('/login', { replace: true })
        return
      }
      if (user.status !== 'ok' || usualResult.status !== 'ok') {
        setUnreachable(true)
        return
      }
      setEmail(user.user.email)
      setJoined(user.user.createdAt ? toDateKey(new Date(user.user.createdAt)) : today)
      setUsual(usualResult.usualJourneys)
    })
    return () => {
      active = false
    }
  }, [navigate, today, attempt])

  useEffect(() => {
    let active = true
    listJourneyRange(start, addDays(start, 6)).then((result) => {
      if (!active) return
      if (result.status === 'logged-out') {
        navigate('/login', { replace: true })
        return
      }
      if (result.status !== 'ok') {
        setUnreachable(true)
        return
      }
      setLoaded({ journeys: result.journeys, noTravelDates: result.noTravelDates, start })
    })
    return () => {
      active = false
    }
  }, [start, navigate, attempt])

  const retry = useCallback(() => {
    setUnreachable(false)
    setLoaded(null)
    setAttempt((value) => value + 1)
  }, [])

  function goToWeek(week: string) {
    setSearchParams(week === currentWeek ? {} : { week })
  }

  function selectDay(date: string | null) {
    const params: Record<string, string> = {}
    if (start !== currentWeek) params.week = start
    if (date) params.day = date
    setSearchParams(params, { replace: true })
  }

  const ready = loaded !== null && loaded.start === start && usual !== null && joined !== null
  const week = ready ? summariseWeek(start, today, joined, loaded.journeys, loaded.noTravelDates, usual) : null
  const firstWeekStart = joined ? weekStartOf(joined) : currentWeek
  const selectedDay = week && selected ? week.days.find((day) => day.date === selected) ?? null : null
  const empty = week !== null && week.travelled.length === 0
  const period = start === currentWeek ? 'this week’s' : start === addDays(currentWeek, -7) ? 'last week’s' : 'this week’s'
  const duration = week ? formatDuration(week.minutes) : null

  return (
    <div className="review">
      <AppBar email={email} />

      <main className="review__content">
        <h1 className="review__title">Review</h1>

        <nav className={unreachable || !ready ? 'review__nav review__nav--dark' : 'review__nav'} aria-label="Week">
          <button
            type="button"
            className="review__icon-button"
            aria-label="Previous week"
            disabled={start <= firstWeekStart}
            onClick={() => goToWeek(addDays(start, -7))}
          >
            <span className="review__nav-icon" style={mask(chevronLeft)} aria-hidden="true" />
          </button>
          <p className="review__nav-title" aria-live="polite">
            {weekTitle(start, today)}
          </p>
          <button
            type="button"
            className="review__icon-button"
            aria-label="Next week"
            disabled={start >= currentWeek}
            onClick={() => goToWeek(addDays(start, 7))}
          >
            <span className="review__nav-icon" style={mask(chevronRight)} aria-hidden="true" />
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

        {!unreachable && !week && (
          <div className="review__loading" aria-busy="true" aria-label="Loading your week">
            {[0, 1, 2].map((item) => (
              <div key={item} className="review__skeleton" aria-hidden="true">
                <span className="review__bone review__bone--short" />
                <span className="review__bone review__bone--title" />
                <span className="review__bone review__bone--line" />
                <span className="review__bone review__bone--mid" />
                <span className="review__bone review__bone--button" />
              </div>
            ))}
          </div>
        )}

        {!unreachable && week && duration && (
          <>
            <section className="review__hero" aria-label="This week’s CO₂e">
              <p className="review__total">
                <strong>{empty ? '—' : weekKg(week.grams)}</strong> kg CO₂e
              </p>
              <button type="button" className="review__pill" onClick={() => setSheet('car')} disabled={week.percentLower === null}>
                {week.percentLower !== null && <span className="review__pill-leaf" style={mask(leafIcon)} aria-hidden="true" />}
                {week.percentLower !== null ? comparisonTitle(week.percentLower) : 'Nothing to compare yet'}
                <span className="review__pill-info" style={mask(infoIcon)} aria-hidden="true" />
              </button>
            </section>

            <dl className="review__stats">
              <div>
                <span className="review__stat-icon" style={mask(leafIcon)} aria-hidden="true" />
                <dt>Distance</dt>
                <dd>
                  <strong>{empty ? '—' : formatNumber(week.totalKm, 0)}</strong> km
                </dd>
              </div>
              <div>
                <span className="review__stat-icon" style={mask(clockIcon)} aria-hidden="true" />
                <dt>Travel time</dt>
                <dd>
                  {empty ? (
                    <>
                      <strong>—</strong> min
                    </>
                  ) : week.minutes >= 60 ? (
                    <>
                      <strong>{Math.floor(week.minutes / 60)}</strong> h <strong>{week.minutes % 60}</strong> min
                    </>
                  ) : (
                    <>
                      <strong>{week.minutes}</strong> min
                    </>
                  )}
                </dd>
              </div>
              <div>
                <span className="review__stat-icon" style={mask(placeIcon)} aria-hidden="true" />
                <dt>Journeys</dt>
                <dd>
                  <strong>{week.travelled.length}</strong>
                </dd>
              </div>
            </dl>

            <WeekStrip week={week} selected={selected} onSelect={(date) => selectDay(date === selected ? null : date)} />

            {selectedDay && <DayPanel day={selectedDay} onClose={() => selectDay(null)} />}

            {empty ? (
              <>
                <p className="review__footnote">
                  {start === currentWeek ? 'Nothing to compare yet.' : 'No comparison yet: no journeys were recorded this week.'}
                </p>
                <p className="review__note">
                  CO₂e by mode, distance by mode and earlier weeks appear once journeys are recorded.
                </p>
              </>
            ) : (
              <>
                <p className="review__footnote">
                  {week.percentLower !== null
                    ? `${Math.abs(week.percentLower)}% compares with driving the same distance in a combustion engine car.`
                    : 'Not enough distance yet to compare with driving.'}
                  {week.legsWithoutDistance > 0
                    ? ` ${plural(week.legsWithoutDistance, 'transport')} ${week.legsWithoutDistance === 1 ? 'has' : 'have'} no distance and ${week.legsWithoutDistance === 1 ? 'is' : 'are'} not included.`
                    : ''}
                  {week.firstWeek ? ' Totals count from the day you joined.' : ''}
                </p>
                <TransportMix week={week} />
                <Link className="review__list-link" to={`/review/journeys?week=${start}`}>
                  <span>
                    <span className="review__list-title">Journeys {start === currentWeek ? 'this week' : 'in this week'}</span>
                    <span className="review__list-sub">{plural(week.travelled.length, 'recorded journey')}, oldest first</span>
                  </span>
                  <img src={chevronRight} alt="" width={20} height={20} />
                </Link>
              </>
            )}

            <button type="button" className="review__source" onClick={() => setSheet('calc')}>
              <span className="review__source-icon" style={mask(infoIcon)} aria-hidden="true" />
              <span>Estimated · {EMISSION_SOURCE} · How we calculate emissions</span>
              <img src={chevronRight} alt="" width={20} height={20} />
            </button>
          </>
        )}
      </main>

      {sheet === 'car' && week && (
        <WeekCarSheet
          period={period}
          distanceKm={week.countedKm}
          grams={week.grams}
          partial={week.legsWithoutDistance > 0}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet === 'calc' && <WeekCalculationSheet onClose={() => setSheet(null)} />}

      <TabBar />
    </div>
  )
}
