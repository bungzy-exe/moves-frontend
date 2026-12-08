import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { getCurrentUser } from '../api/auth'
import {
  answerUsualJourney,
  deleteJourney,
  listJourneys,
  listMissingDays,
  restoreJourney,
  setNoTravel,
  toDateKey,
  type Journey,
  type UsualAnswer,
} from '../api/journeys'
import { listUsualJourneys, type UsualJourney } from '../api/usualJourneys'
import clockIcon from '../assets/icon-clock.svg'
import plusWhiteIcon from '../assets/icon-plus-white.svg'
import AnswerCard from '../components/AnswerCard'
import AppBar from '../components/AppBar'
import Banner from '../components/Banner'
import Button from '../components/Button'
import DayStatusCard from '../components/DayStatusCard'
import EmissionsCard from '../components/EmissionsCard'
import MissingDaysBanner from '../components/MissingDaysBanner'
import RecordedJourneyRow from '../components/RecordedJourneyRow'
import TabBar from '../components/TabBar'
import Toast from '../components/Toast'
import UsualJourneyCard from '../components/UsualJourneyCard'
import infoIcon from '../assets/icon-info.svg'
import { formatKm, journeyDistance } from '../data/distance'
import { carGrams, EMISSION_SOURCE, formatKg, journeyGrams } from '../data/emissions'
import type { Day } from '../data/modes'
import './TodayPage.css'

const WEEKDAYS: Day[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']

type ToastState = {
  message: string
  undo?: { kind: 'delete' | 'restore'; id: string }
  link?: string
}

type AnswerState = { id: string; answer: UsualAnswer }

function twoDigits(value: number) {
  return String(value).padStart(2, '0')
}

function formatDate(date: Date) {
  const weekday = date.toLocaleDateString('en-GB', { weekday: 'long' })
  const month = date.toLocaleDateString('en-GB', { month: 'long' })
  return `${weekday}, ${date.getDate()} ${month}`
}

function byStartTime(a: { startTime: string | null }, b: { startTime: string | null }) {
  return (a.startTime ?? '99:99').localeCompare(b.startTime ?? '99:99')
}

function routeName(journey: UsualJourney) {
  return `${journey.fromPlaceId.name} → ${journey.toPlaceId.name}`
}

export default function TodayPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState<string | null>(null)
  const [journeys, setJourneys] = useState<UsualJourney[] | null>(null)
  const [unreachable, setUnreachable] = useState(false)
  const [now, setNow] = useState(() => new Date())
  const [recorded, setRecorded] = useState<Journey[]>([])
  const [noTravel, setNoTravelState] = useState(false)
  const [missingDays, setMissingDays] = useState<string[]>([])
  const [dayBusy, setDayBusy] = useState(false)
  const [dayFailed, setDayFailed] = useState(false)
  const [saving, setSaving] = useState<AnswerState | null>(null)
  const [failed, setFailed] = useState<AnswerState | null>(null)
  const [toast, setToast] = useState<ToastState | null>(() => {
    const state = location.state as { toast?: string; restoreId?: string; link?: string } | null
    if (!state?.toast) return null
    if (state.restoreId) return { message: state.toast, undo: { kind: 'restore', id: state.restoreId } }
    return { message: state.toast, link: state.link }
  })

  useEffect(() => {
    getCurrentUser().then((user) => {
      if (!user) {
        navigate('/login', { replace: true })
        return
      }
      setEmail(user.email)
    })
    listUsualJourneys().then((result) => {
      if (result.status === 'ok') setJourneys(result.usualJourneys)
      if (result.status === 'unreachable') setUnreachable(true)
    })
    listMissingDays(toDateKey(new Date())).then((result) => {
      if (result.status === 'ok') setMissingDays(result.dates)
    })
    listJourneys(toDateKey(new Date())).then((result) => {
      if (result.status === 'ok') {
        setRecorded(result.journeys)
        setNoTravelState(result.noTravel)
      }
      if (result.status === 'unreachable') setUnreachable(true)
    })
  }, [navigate])

  useEffect(() => {
    if (!toast) return
    window.history.replaceState({}, '')
    const timer = setTimeout(() => setToast(null), toast.undo || toast.link ? 8000 : 4000)
    return () => clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30 * 1000)
    return () => clearInterval(timer)
  }, [])

  const nowTime = `${twoDigits(now.getHours())}:${twoDigits(now.getMinutes())}`
  const today = WEEKDAYS[now.getDay()]
  const answeredIds = new Set(recorded.map((journey) => journey.usualJourneyId))

  const todaysUsual = (journeys ?? [])
    .filter((journey) => journey.days.length === 0 || journey.days.includes(today))
    .filter((journey) => !answeredIds.has(journey._id))
    .sort(byStartTime)

  const needsAnswer = todaysUsual.filter(
    (journey) => journey.startTime !== null && journey.startTime <= nowTime,
  )
  const laterToday = todaysUsual.filter(
    (journey) => journey.startTime === null || journey.startTime > nowTime,
  )

  const travelled = recorded.filter((journey) => journey.source !== 'skipped')
  const skipped = recorded.filter((journey) => journey.source === 'skipped')
  let countedGrams = 0
  let countedKm = 0
  for (const journey of travelled) {
    const grams = journeyGrams(journey.legs)
    const km = journeyDistance(journey)
    if (grams === null || km === null) continue
    countedGrams += grams
    countedKm += km
  }
  const percentLower =
    countedKm > 0 ? Math.round((1 - countedGrams / carGrams(countedKm)) * 100) : 0
  const skippedByNoTravel = skipped.filter((journey) => journey.fromNoTravel).length
  const showNotRecorded = !noTravel && travelled.length === 0 && needsAnswer.length === 0

  function usualModes(journey: Journey) {
    const usual = (journeys ?? []).find((item) => item._id === journey.usualJourneyId)
    return usual?.legs.map((leg) => leg.mode) ?? []
  }
  const distances = travelled.map(journeyDistance)
  const recordedKm = distances.every((distance) => distance !== null)
    ? distances.reduce<number>((sum, distance) => sum + (distance ?? 0), 0)
    : null

  async function handleAnswer(journey: UsualJourney, answer: UsualAnswer) {
    setSaving({ id: journey._id, answer })
    setFailed(null)
    const result = await answerUsualJourney(journey._id, toDateKey(new Date()), answer)
    setSaving(null)

    if (result.status === 'ok') {
      setRecorded((current) => [...current, result.journey].sort(byStartTime))
      const message =
        answer === 'usual'
          ? `${routeName(journey)} recorded as usual`
          : `${routeName(journey)} skipped for today`
      setToast({ message, undo: { kind: 'delete', id: result.journey._id } })
      return
    }
    if (result.status === 'logged-out') {
      navigate('/login', { replace: true })
      return
    }
    if (result.status === 'already-answered') {
      const fresh = await listJourneys(toDateKey(new Date()))
      if (fresh.status === 'ok') {
        setRecorded(fresh.journeys)
        setNoTravelState(fresh.noTravel)
      }
      return
    }
    setFailed({ id: journey._id, answer })
  }

  async function reloadDay() {
    const fresh = await listJourneys(toDateKey(new Date()))
    if (fresh.status === 'ok') {
      setRecorded(fresh.journeys)
      setNoTravelState(fresh.noTravel)
    }
  }

  async function handleNoTravel(value: boolean) {
    setDayBusy(true)
    setDayFailed(false)
    const result = await setNoTravel(toDateKey(new Date()), value)
    if (result === 'logged-out') {
      navigate('/login', { replace: true })
      return
    }
    if (result === 'unreachable') setDayFailed(true)
    await reloadDay()
    setDayBusy(false)
  }

  async function handleUndo(undo: NonNullable<ToastState['undo']>) {
    setToast(null)
    if (undo.kind === 'restore') {
      const result = await restoreJourney(undo.id)
      if (result.status === 'ok') {
        const fresh = await listJourneys(toDateKey(new Date()))
        if (fresh.status === 'ok') {
          setRecorded(fresh.journeys)
          setNoTravelState(fresh.noTravel)
        }
        return
      }
      if (result.status === 'logged-out') {
        navigate('/login', { replace: true })
        return
      }
      if (result.status === 'already-answered') {
        setToast({ message: 'This journey already has an answer for today.' })
        return
      }
      setToast({ message: 'Couldn’t undo. Check your connection and try again.' })
      return
    }

    const result = await deleteJourney(undo.id)
    if (result === 'ok' || result === 'not-found') {
      setRecorded((current) => current.filter((journey) => journey._id !== undo.id))
      return
    }
    if (result === 'logged-out') {
      navigate('/login', { replace: true })
      return
    }
    setToast({ message: 'Couldn’t undo. Check your connection and try again.' })
  }

  return (
    <div className="today">
      <AppBar email={email} />

      <main className="today__content">
        <div className="today__header">
          <div>
            <p className="today__date">{formatDate(now)}</p>
            <h1 className="today__title">Today</h1>
          </div>
          <Button variant="neutral" size="small" icon={plusWhiteIcon} href="/journeys/new">
            Add journey
          </Button>
        </div>

        {unreachable && (
          <Banner title="Couldn’t load your journeys" body="Check your connection and try again." />
        )}

        <MissingDaysBanner dates={missingDays} />

        {dayFailed && (
          <Banner title="Couldn’t save your day" body="Check your connection and try again." />
        )}

        {(noTravel || (showNotRecorded && journeys !== null)) && (
          <DayStatusCard
            noTravel={noTravel}
            skippedCount={skippedByNoTravel}
            busy={dayBusy}
            onDidntTravel={() => handleNoTravel(true)}
            onUndo={() => handleNoTravel(false)}
          />
        )}

        {needsAnswer.length > 0 && (
          <section className="today__section" aria-labelledby="needs-answer">
            <h2 className="today__section-label" id="needs-answer">
              Needs your answer · {needsAnswer.length}
            </h2>
            {needsAnswer.map((journey) => (
              <div key={journey._id} className="today__answer">
                {failed?.id === journey._id && (
                  <Banner
                    title={
                      failed.answer === 'usual'
                        ? `Couldn’t save ${routeName(journey)}`
                        : `Couldn’t skip ${routeName(journey)}`
                    }
                    body={
                      failed.answer === 'usual'
                        ? 'Nothing is lost. Tap As usual again to retry.'
                        : 'Nothing is lost. Tap Skip this journey again to retry.'
                    }
                  />
                )}
                <AnswerCard
                  journey={journey}
                  saving={saving?.id === journey._id ? saving.answer : null}
                  onAsUsual={() => handleAnswer(journey, 'usual')}
                  onSomethingElse={() => navigate(`/journeys/new?usual=${journey._id}`)}
                  onSkip={() => handleAnswer(journey, 'skipped')}
                />
              </div>
            ))}
          </section>
        )}

        {laterToday.length > 0 && (
          <section className="today__section" aria-labelledby="later-today">
            <div className="today__section-head">
              <h2 className="today__section-label" id="later-today">
                Later today · {laterToday.length}
              </h2>
              <span className="today__now">
                <img src={clockIcon} alt="" width={16} height={16} />
                Now {nowTime}
              </span>
            </div>
            {laterToday.map((journey) => (
              <UsualJourneyCard key={journey._id} journey={journey} />
            ))}
          </section>
        )}

        {travelled.length > 0 ? (
          <section className="today__section" aria-labelledby="recorded-today">
            <div className="today__section-head">
              <h2 className="today__section-label" id="recorded-today">
                Recorded · {travelled.length}
                {recordedKm !== null && recordedKm > 0 && ` · ${formatKm(recordedKm)}`}
              </h2>
              {countedKm > 0 && (
                <span className="today__co2">about {formatKg(countedGrams)} CO₂e</span>
              )}
            </div>
            {percentLower >= 1 && <EmissionsCard percentLower={percentLower} />}
            <ul className="today__recorded">
              {travelled.map((journey) => (
                <li key={journey._id}>
                  <RecordedJourneyRow journey={journey} href={`/journeys/${journey._id}`} />
                </li>
              ))}
            </ul>
            <p className="today__source">
              <span
                className="today__source-icon"
                aria-hidden="true"
                style={{ maskImage: `url("${infoIcon}")`, WebkitMaskImage: `url("${infoIcon}")` }}
              />
              Estimated · {EMISSION_SOURCE} · How we calculate emissions
            </p>
          </section>
        ) : null}
        {skipped.length > 0 && (
          <section className="today__section" aria-labelledby="skipped-today">
            <h2 className="today__section-label" id="skipped-today">
              {noTravel ? 'Skipped today' : 'Skipped'} · {skipped.length}
            </h2>
            <ul className="today__recorded today__skipped">
              {skipped.map((journey) => (
                <li key={journey._id}>
                  <RecordedJourneyRow journey={journey} modes={usualModes(journey)} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>

      {toast && (
        <Toast
          message={toast.message}
          actionLabel={toast.undo ? 'Undo' : toast.link ? 'View' : undefined}
          onAction={
            toast.undo
              ? () => handleUndo(toast.undo as NonNullable<ToastState['undo']>)
              : toast.link
                ? () => navigate(toast.link as string)
                : undefined
          }
        />
      )}

      <TabBar />
    </div>
  )
}
