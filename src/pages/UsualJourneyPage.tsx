import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { answerUsualJourney, listJourneys, toDateKey, type UsualAnswer } from '../api/journeys'
import { listUsualJourneys, type UsualJourney } from '../api/usualJourneys'
import chevronLeft from '../assets/icon-chevron-left.svg'
import Banner from '../components/Banner'
import Button from '../components/Button'
import { dayPath, formatShortDay, isValidDateKey, parseDateKey, usualJourneysOn } from '../data/days'
import { formatKm } from '../data/distance'
import { formatKg, journeyGrams, PROVISIONAL_MODES } from '../data/emissions'
import { formatNumber, legCo2Line, legStartTimes, MODE_COLORS, ZERO_MODES } from '../data/legs'
import { modeInfo, type Day } from '../data/modes'
import './JourneyDetailsPage.css'
import './UsualJourneyPage.css'

type ViewState = 'general' | 'open' | 'soon' | 'later' | 'next'

const SOON_MINUTES = 30
const DAY_ORDER: Day[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']
const DAY_NAMES: Record<Day, string> = {
  mon: 'Mon',
  tue: 'Tue',
  wed: 'Wed',
  thu: 'Thu',
  fri: 'Fri',
  sat: 'Sat',
  sun: 'Sun',
}

function minutesOf(time: string) {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

function daysText(days: Day[]) {
  if (days.length === 0 || days.length === 7) return 'every day'
  const sorted = DAY_ORDER.filter((day) => days.includes(day))
  if (sorted.join() === 'mon,tue,wed,thu,fri') return 'on weekdays'
  if (sorted.join() === 'sat,sun') return 'on weekends'
  return `on ${sorted.map((day) => DAY_NAMES[day]).join(', ')}`
}

function viewStateFor(journey: UsualJourney, date: string | null): ViewState {
  if (!date || usualJourneysOn([journey], date).length === 0) return 'general'
  const now = new Date()
  const today = toDateKey(now)
  if (date > today) return 'next'
  if (date < today || journey.startTime === null) return date < today ? 'open' : 'later'
  const untilStart = minutesOf(journey.startTime) - (now.getHours() * 60 + now.getMinutes())
  if (untilStart <= 0) return 'open'
  return untilStart <= SOON_MINUTES ? 'soon' : 'later'
}

function routeName(journey: UsualJourney) {
  return `${journey.fromPlaceId.name} → ${journey.toPlaceId.name}`
}

export default function UsualJourneyPage() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const requested = searchParams.get('date')
  const date = requested !== null && isValidDateKey(requested) ? requested : null
  return <UsualJourneyView key={`${id}-${date}`} id={id ?? ''} date={date} />
}

function UsualJourneyView({ id, date }: { id: string; date: string | null }) {
  const navigate = useNavigate()
  const [journey, setJourney] = useState<UsualJourney | null>(null)
  const [view, setView] = useState<ViewState>('general')
  const [failed, setFailed] = useState(false)
  const [saving, setSaving] = useState<UsualAnswer | null>(null)
  const [saveFailed, setSaveFailed] = useState<UsualAnswer | null>(null)

  const backPath = date ? dayPath(date) : '/today'

  useEffect(() => {
    let active = true
    Promise.all([listUsualJourneys(), date ? listJourneys(date) : Promise.resolve(null)]).then(
      ([usualResult, dayResult]) => {
        if (!active) return
        if (usualResult.status === 'logged-out' || dayResult?.status === 'logged-out') {
          navigate('/login', { replace: true })
          return
        }
        if (usualResult.status !== 'ok') {
          setFailed(true)
          return
        }
        const found = usualResult.usualJourneys.find((item) => item._id === id)
        if (!found) {
          navigate(backPath, { replace: true })
          return
        }
        const answered =
          dayResult?.status === 'ok'
            ? dayResult.journeys.find((item) => item.usualJourneyId === id)
            : undefined
        if (answered && answered.source !== 'skipped') {
          navigate(`/journeys/${answered._id}`, { replace: true })
          return
        }
        setJourney(found)
        setView(answered ? 'general' : viewStateFor(found, date))
      },
    )
    return () => {
      active = false
    }
  }, [id, date, backPath, navigate])

  async function handleAnswer(answer: UsualAnswer) {
    if (!journey || !date) return
    setSaving(answer)
    setSaveFailed(null)
    const result = await answerUsualJourney(journey._id, date, answer)
    setSaving(null)
    if (result.status === 'ok' || result.status === 'already-answered') {
      const when = dayPath(date) === '/today' ? 'for today' : 'for that day'
      const toast =
        answer === 'usual'
          ? `${routeName(journey)} recorded as usual`
          : `${routeName(journey)} skipped ${when}`
      navigate(backPath, { replace: true, state: result.status === 'ok' ? { toast } : null })
      return
    }
    if (result.status === 'logged-out') {
      navigate('/login', { replace: true })
      return
    }
    setSaveFailed(answer)
  }

  const bar = (
    <header className="journey-details__bar">
      <button
        type="button"
        className="journey-details__back"
        aria-label="Back"
        onClick={() => navigate(backPath)}
      >
        <img src={chevronLeft} alt="" width={24} height={24} />
      </button>
      <h1 className="journey-details__heading">Journey</h1>
    </header>
  )

  if (!journey) {
    return (
      <main className="journey-details">
        {bar}
        <div className="journey-details__content">
          {failed && (
            <Banner title="Couldn’t load this journey" body="Check your connection and try again." />
          )}
        </div>
      </main>
    )
  }

  const shortDay = date ? formatShortDay(date) : ''
  const metaByView: Record<ViewState, string> = {
    general: `Usual journey · ${daysText(journey.days)}`,
    open: `${shortDay} · usual journey, not answered yet`,
    soon: `${shortDay} · usual journey, leaves at ${journey.startTime ?? ''}`,
    later: `${shortDay} · later today, usual journey`,
    next: `${shortDay} · next usual journey`,
  }

  const knownDistance = journey.legs.every((leg) => leg.distanceKm !== null)
  const knownDuration = journey.legs.every((leg) => leg.durationMin !== null)
  const distance = journey.legs.reduce((sum, leg) => sum + (leg.distanceKm ?? 0), 0)
  const duration = journey.legs.reduce((sum, leg) => sum + (leg.durationMin ?? 0), 0)
  const grams = journeyGrams(journey.legs)
  const answerable = view === 'open' || view === 'soon'
  const summary = [
    knownDistance && distance > 0 ? formatKm(distance) : null,
    knownDuration && duration > 0 ? `${duration} min` : null,
    answerable && grams !== null && grams > 0 ? `${formatKg(grams)} CO₂e` : null,
    view === 'open' ? 'not included until you answer' : null,
    view === 'soon' ? 'included after you answer' : null,
  ]
    .filter(Boolean)
    .join(' · ')
  const starts = legStartTimes(journey.startTime, journey.legs)

  let footer: string | null = null
  if (view === 'next' && date) {
    const weekday = parseDateKey(date).toLocaleDateString('en-GB', { weekday: 'long' })
    footer = `You can answer this on ${weekday}.`
  }
  if (view === 'later') {
    footer = journey.startTime
      ? `Moves asks how it went from ${journey.startTime}.`
      : 'Moves asks how it went later today.'
  }
  if (view === 'general') {
    footer = journey.startTime
      ? `On each of those days Moves asks how it went from ${journey.startTime}. Nothing is recorded by itself.`
      : 'On each of those days Moves asks how it went. Nothing is recorded by itself.'
  }

  return (
    <main className="journey-details">
      {bar}

      <div className="journey-details__content">
        <div className="journey-details__intro">
          <p className="journey-details__meta">{metaByView[view]}</p>
          <h2 className="journey-details__title">{routeName(journey)}</h2>
          <p className="usual-view__sub">
            Usual{journey.startTime ? ` · ${journey.startTime}` : ''}
          </p>
        </div>

        <section className="usual-view__card" aria-labelledby="usually-label">
          <h3 className="usual-view__label" id="usually-label">
            Usually
          </h3>
          {summary && <p className="usual-view__summary">{summary}</p>}
          <ol className="journey-details__legs">
            {journey.legs.map((leg, index) => {
              const info = modeInfo(leg.mode)
              const headline = [
                info.label,
                leg.distanceKm === null ? 'distance unknown' : `${formatNumber(leg.distanceKm)} km`,
                leg.durationMin === null ? null : `${leg.durationMin} min`,
              ]
                .filter(Boolean)
                .join(' · ')
              const unknown = leg.distanceKm === null && !ZERO_MODES.includes(leg.mode)
              const co2 = answerable ? legCo2Line(leg) : 'Not included until you answer'
              const provisional = answerable && PROVISIONAL_MODES.includes(leg.mode) && leg.distanceKm !== null
              return (
                <li key={leg._id} className="journey-details__leg">
                  <span className="journey-details__time">{starts[index] ?? ''}</span>
                  <span
                    className={
                      unknown
                        ? 'journey-details__line journey-details__line--unknown'
                        : 'journey-details__line'
                    }
                    style={{ background: MODE_COLORS[leg.mode] }}
                  />
                  <img src={info.icon} alt="" width={22} height={22} />
                  <div className="journey-details__leg-text">
                    <p className="journey-details__leg-title">{headline}</p>
                    {journey.legs.length > 1 && (
                      <p className="journey-details__leg-line journey-details__leg-line--muted">
                        {leg.fromName} → {leg.toName}
                      </p>
                    )}
                    <p className="journey-details__leg-line">{co2}</p>
                    <p className="journey-details__leg-source">
                      From your usual journey{provisional ? ' · factor is a project estimate' : ''}
                    </p>
                  </div>
                </li>
              )
            })}
          </ol>
        </section>

        {saveFailed && (
          <Banner
            title={saveFailed === 'usual' ? 'Couldn’t save your answer' : 'Couldn’t skip this journey'}
            body="Nothing is lost. Check your connection and try again."
          />
        )}

        {view === 'open' && (
          <div className="usual-view__actions">
            <div className="usual-view__choices">
              <Button disabled={saving !== null} onClick={() => handleAnswer('usual')}>
                {saving === 'usual' ? 'Saving…' : 'As usual'}
              </Button>
              <Button
                variant="secondary"
                disabled={saving !== null}
                onClick={() => navigate(`/journeys/new?usual=${journey._id}&date=${date}`)}
              >
                Something else
              </Button>
            </div>
            <button
              type="button"
              className="usual-view__skip"
              disabled={saving !== null}
              onClick={() => handleAnswer('skipped')}
            >
              {saving === 'skipped' ? 'Skipping…' : 'Skip this journey'}
            </button>
          </div>
        )}

        {footer && <p className="usual-view__footer">{footer}</p>}
      </div>
    </main>
  )
}
