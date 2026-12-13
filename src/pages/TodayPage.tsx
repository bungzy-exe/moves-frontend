import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { loadCurrentUser } from '../api/auth'
import {
  answerUsualJourney,
  confirmJourney,
  deleteJourney,
  listJourneys,
  listMissingDays,
  listPlanned,
  restoreJourney,
  unconfirmJourney,
  setNoTravel,
  toDateKey,
  type Journey,
  type UsualAnswer,
} from '../api/journeys'
import { listUsualJourneys, type UsualJourney } from '../api/usualJourneys'
import clockIcon from '../assets/icon-clock.svg'
import chevronRight from '../assets/icon-chevron-right.svg'
import plusWhiteIcon from '../assets/icon-plus-white.svg'
import AnswerCard from '../components/AnswerCard'
import CarReferenceSheet from '../components/CarReferenceSheet'
import { MIN_CAR_REFERENCE_GRAMS } from '../data/methods'
import AppBar from '../components/AppBar'
import Banner from '../components/Banner'
import Button from '../components/Button'
import DayStatusCard from '../components/DayStatusCard'
import EmissionsCard from '../components/EmissionsCard'
import MissingDaysBanner from '../components/MissingDaysBanner'
import PlannedAnswerCard from '../components/PlannedAnswerCard'
import PlannedLaterCard from '../components/PlannedLaterCard'
import RecordedJourneyRow from '../components/RecordedJourneyRow'
import TabBar from '../components/TabBar'
import Toast from '../components/Toast'
import UsualJourneyCard from '../components/UsualJourneyCard'
import infoIcon from '../assets/icon-info.svg'
import logoSymbol from '../assets/logo-symbol.svg'
import plusIcon from '../assets/icon-plus.svg'
import calendarIcon from '../assets/icon-calendar.svg'
import { formatKm, journeyDistance } from '../data/distance'
import { carGrams, EMISSION_SOURCE, formatKg, journeyGrams } from '../data/emissions'
import type { Day } from '../data/modes'
import { upcomingEntries } from '../data/upcoming'
import './TodayPage.css'


const WEEKDAYS: Day[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']

type ToastState = {
  message: string
  undo?: { kind: 'delete' | 'restore' | 'unconfirm'; id: string }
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
  const [dayLoaded, setDayLoaded] = useState(false)
  const [showCarSheet, setShowCarSheet] = useState(false)
  const [now, setNow] = useState(() => new Date())
  const [recorded, setRecorded] = useState<Journey[]>([])
  const [noTravel, setNoTravelState] = useState(false)
  const [missingDays, setMissingDays] = useState<string[]>([])
  const [plannedCount, setPlannedCount] = useState(0)
  const [plannedToday, setPlannedToday] = useState<Journey[]>([])
  const [planBusy, setPlanBusy] = useState<string | null>(null)
  const [dayBusy, setDayBusy] = useState(false)
  const [dayFailed, setDayFailed] = useState(false)
  const [saving, setSaving] = useState<AnswerState | null>(null)
  const [failed, setFailed] = useState<AnswerState | null>(null)
  const [toast, setToast] = useState<ToastState | null>(() => {
    const state = location.state as {
      toast?: string
      restoreId?: string
      deleteId?: string
      unconfirmId?: string
      link?: string
    } | null
    if (!state?.toast) return null
    if (state.deleteId) return { message: state.toast, undo: { kind: 'delete', id: state.deleteId } }
    if (state.restoreId) return { message: state.toast, undo: { kind: 'restore', id: state.restoreId } }
    if (state.unconfirmId) return { message: state.toast, undo: { kind: 'unconfirm', id: state.unconfirmId } }
    return { message: state.toast, link: state.link }
  })

  const loadAll = useCallback(() => {
    loadCurrentUser().then((result) => {
      if (result.status === 'logged-out') {
        navigate('/login', { replace: true })
        return
      }
      if (result.status === 'ok') setEmail(result.user.email)
      else setUnreachable(true)
    })
    listUsualJourneys().then((result) => {
      if (result.status === 'ok') setJourneys(result.usualJourneys)
      if (result.status === 'unreachable') setUnreachable(true)
    })
    listMissingDays(toDateKey(new Date())).then((result) => {
      if (result.status === 'ok') setMissingDays(result.dates)
    })
    listPlanned().then((result) => {
       if (result.status === 'ok') {
        setPlannedCount(
          result.planned.filter((journey) => journey.date > toDateKey(new Date())).length,
        )
      }
    })
    listJourneys(toDateKey(new Date())).then((result) => {
      if (result.status === 'ok') {
        setRecorded(result.journeys)
        setPlannedToday(result.planned)
        setNoTravelState(result.noTravel)
        setDayLoaded(true)
      }
      if (result.status === 'unreachable') setUnreachable(true)
    })
  }, [navigate])

  useEffect(() => {
    let active = true
    Promise.resolve().then(() => {
      if (active) loadAll()
    })
    return () => {
      active = false
    }
  }, [loadAll])

  function retry() {
    setUnreachable(false)
    setJourneys(null)
    setDayLoaded(false)
    loadAll()
  }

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

  const upcomingTotal = plannedCount + upcomingEntries([], journeys ?? []).length

  const nowTime = `${twoDigits(now.getHours())}:${twoDigits(now.getMinutes())}`
  const today = WEEKDAYS[now.getDay()]
  const answeredIds = new Set(
    [...recorded, ...plannedToday].map((journey) => journey.usualJourneyId),
  )

  const todaysUsual = (journeys ?? [])
    .filter((journey) => {
      if (!journey.createdAt || journey.startTime === null) return true
      const created = new Date(journey.createdAt)
      if (toDateKey(created) !== toDateKey(now)) return true
      return journey.startTime > `${twoDigits(created.getHours())}:${twoDigits(created.getMinutes())}`
    })
    .filter((journey) => journey.days.length === 0 || journey.days.includes(today))
    .filter((journey) => !answeredIds.has(journey._id))
    .sort(byStartTime)

  const answerLeadMinutes = 60
  const soon = new Date(now.getTime() + answerLeadMinutes * 60_000)
  const dueTime =
    toDateKey(soon) === toDateKey(now)
      ? `${twoDigits(soon.getHours())}:${twoDigits(soon.getMinutes())}`
      : '23:59'

  const needsAnswer = todaysUsual.filter(
    (journey) => journey.startTime !== null && journey.startTime <= dueTime,
  )
  const laterToday = todaysUsual.filter(
    (journey) => journey.startTime === null || journey.startTime > dueTime,
  )

  const plannedNeeds = plannedToday.filter(
    (journey) => journey.startTime !== null && journey.startTime <= dueTime,
  )
  const plannedLater = plannedToday.filter(
    (journey) => journey.startTime === null || journey.startTime > dueTime,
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
  const showNotRecorded = !noTravel && travelled.length === 0 && needsAnswer.length + plannedNeeds.length === 0

  function usualModes(journey: Journey) {
    const usual = (journeys ?? []).find((item) => item._id === journey.usualJourneyId)
    return usual?.legs.map((leg) => leg.mode) ?? []
  }
  const recordedKm = travelled
    .map(journeyDistance)
    .reduce<number>((sum, distance) => sum + (distance ?? 0), 0)
  const notIncluded = travelled.filter((journey) => journeyGrams(journey.legs) === null).length
  const lateEvening = now.getHours() >= 23
  const loading = !unreachable && (journeys === null || !dayLoaded)
  const firstUse =
    !loading && !unreachable && (journeys ?? []).length === 0 && recorded.length === 0 && !noTravel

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
      setPlannedToday(fresh.planned)
      setNoTravelState(fresh.noTravel)
    }
  }

  async function handleAsPlanned(journey: Journey) {
    setPlanBusy(journey._id)
    const result = await confirmJourney(journey._id)
    if (result.status === 'ok') {
      await reloadDay()
      setToast({ message: 'Journey recorded', undo: { kind: 'unconfirm', id: journey._id } })
    } else if (result.status === 'logged-out') {
      navigate('/login', { replace: true })
    } else {
      setToast({ message: 'Couldn’t save. Check your connection and try again.' })
    }
    setPlanBusy(null)
  }

  async function handleDidntTravel(journey: Journey) {
    setPlanBusy(journey._id)
    const result = await deleteJourney(journey._id)
    if (result === 'ok' || result === 'not-found') {
      setPlannedToday((current) => current.filter((item) => item._id !== journey._id))
      setToast({ message: 'Plan removed', undo: { kind: 'restore', id: journey._id } })
    } else if (result === 'logged-out') {
      navigate('/login', { replace: true })
    } else {
      setToast({ message: 'Couldn’t remove the plan. Check your connection and try again.' })
    }
    setPlanBusy(null)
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
    if (undo.kind === 'unconfirm') {
      const result = await unconfirmJourney(undo.id)
      if (result.status === 'ok') {
        await reloadDay()
      } else if (result.status === 'logged-out') {
        navigate('/login', { replace: true })
      } else {
        setToast({ message: 'Couldn’t undo. Check your connection and try again.' })
      }
      return
    }
    if (undo.kind === 'restore') {
      const result = await restoreJourney(undo.id)
      if (result.status === 'ok') {
        const fresh = await listJourneys(toDateKey(new Date()))
        if (fresh.status === 'ok') {
          setRecorded(fresh.journeys)
          setPlannedToday(fresh.planned)
          listPlanned().then((planned) => {
            if (planned.status === 'ok') {
              setPlannedCount(
                planned.planned.filter((item) => item.date > toDateKey(new Date())).length,
              )
            }
          })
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
      listPlanned().then((planned) => {
        if (planned.status === 'ok') {
          setPlannedCount(planned.planned.filter((item) => item.date > toDateKey(new Date())).length)
        }
      })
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
          <div className="today__offline">
            <Banner
              title="Can’t reach your journal"
              body="Check your connection and try again. Nothing you saved is lost."
            />
            <div>
              <Button variant="secondary" size="small" onClick={retry}>
                Try again
              </Button>
            </div>
            <p className="today__note">
              Add journey stays open, but saving needs the journal to be reachable again.
            </p>
          </div>
        )}

        {loading && (
          <div className="today__loading" aria-busy="true" aria-label="Loading your day">
            {[0, 1, 2].map((item) => (
              <div key={item} className="today__skeleton" aria-hidden="true">
                <span className="today__bone today__bone--short" />
                <span className="today__bone today__bone--title" />
                <span className="today__bone today__bone--line" />
                <span className="today__bone today__bone--mid" />
                <span className="today__bone today__bone--button" />
              </div>
            ))}
          </div>
        )}

        {!unreachable && !loading && (
          <>
        {upcomingTotal > 0 && (
          <Link className="today__upcoming" to="/upcoming">
            <img src={calendarIcon} alt="" width={20} height={20} />
            <span>Upcoming journeys · {upcomingTotal} scheduled</span>
            <img src={chevronRight} alt="" width={6} height={11} />
          </Link>
        )}

        <MissingDaysBanner dates={missingDays} />

        {dayFailed && (
          <Banner title="Couldn’t save your day" body="Check your connection and try again." />
        )}

        {firstUse && (
          <section className="today__first-use" aria-labelledby="first-use-title">
            <img src={logoSymbol} alt="" width={52} height={52} />
            <h2 className="today__first-title" id="first-use-title">
              Set up your usual journey
            </h2>
            <p className="today__first-body">
              Name the places you travel between and the journey you make most days. After that,
              recording a normal day takes one tap.
            </p>
            <div className="today__first-actions">
              <Button href="/setup">Set up usual journey</Button>
              <Button variant="secondary" icon={plusIcon} href="/journeys/new">
                Add a single journey instead
              </Button>
            </div>
          </section>
        )}
        {firstUse && (
          <p className="today__note">
            You can also skip setup and add single journeys with + Add journey. Today stays “not
            recorded” until you do.
          </p>
        )}

        {!firstUse && (noTravel || (showNotRecorded && laterToday.length === 0 && journeys !== null)) && (
          <DayStatusCard
            noTravel={noTravel}
            skippedCount={skippedByNoTravel}
            busy={dayBusy}
            onDidntTravel={() => handleNoTravel(true)}
            onUndo={() => handleNoTravel(false)}
          />
        )}

        {needsAnswer.length + plannedNeeds.length > 0 && (
          <section className="today__section" aria-labelledby="needs-answer">
            <h2 className="today__section-label" id="needs-answer">
              Needs your answer · {needsAnswer.length + plannedNeeds.length}
            </h2>
            {plannedNeeds.map((journey) => (
              <PlannedAnswerCard
                key={journey._id}
                journey={journey}
                busy={planBusy === journey._id}
                onAsPlanned={() => handleAsPlanned(journey)}
                onDidntTravel={() => handleDidntTravel(journey)}
              />
            ))}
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
                  href={`/usual/${journey._id}?date=${toDateKey(now)}`}
                  onAsUsual={() => handleAnswer(journey, 'usual')}
                  onSomethingElse={() => navigate(`/journeys/new?usual=${journey._id}`)}
                  onSkip={() => handleAnswer(journey, 'skipped')}
                />
              </div>
            ))}
            {lateEvening && (
              <p className="today__note">
                Unanswered journeys aren’t included. After midnight they move to Days to record.
              </p>
            )}
          </section>
        )}

        {laterToday.length + plannedLater.length > 0 && (
          <section className="today__section" aria-labelledby="later-today">
            <div className="today__section-head">
              <h2 className="today__section-label" id="later-today">
                Later today · {laterToday.length + plannedLater.length}
              </h2>
              <span className="today__now">
                <img src={clockIcon} alt="" width={14} height={14} />
                Now {nowTime}
              </span>
            </div>
            {plannedLater.map((journey) => (
              <PlannedLaterCard key={journey._id} journey={journey} />
            ))}
            {laterToday.map((journey) => (
              <UsualJourneyCard
                key={journey._id}
                journey={journey}
                href={`/usual/${journey._id}?date=${toDateKey(now)}`}
              />
            ))}
          </section>
        )}

        {!firstUse && showNotRecorded && laterToday.length > 0 && journeys !== null && (
          <section className="today__waiting" aria-label="Nothing recorded yet">
            <p className="today__note">
              Nothing recorded yet today. A usual journey asks how it went once its usual arrival
              time has passed.
            </p>
            <button
              type="button"
              className="today__skip"
              disabled={dayBusy}
              onClick={() => handleNoTravel(true)}
            >
              {dayBusy ? 'Saving…' : 'I didn’t travel today'}
            </button>
            <p className="today__skip-note">
                {laterToday.length > 1
                ? 'Skips all of today’s usual journeys'
                : 'Skips today’s usual journey'}
            </p>
          </section>
        )}

        {travelled.length > 0 ? (
          <section className="today__section" aria-labelledby="recorded-today">
            <div className="today__total">
              <div className="today__section-head">
                <h2 className="today__section-label" id="recorded-today">
                  Recorded · {travelled.length}
                  {recordedKm > 0 && ` · ${formatKm(recordedKm)}`}
                </h2>
                {countedKm > 0 && (
                  <span className="today__co2">
                    {notIncluded > 0 ? 'at least' : 'about'} {formatKg(countedGrams)} CO₂e
                  </span>
                )}
              
             </div> 
            {countedKm > 0 && carGrams(countedKm) >= MIN_CAR_REFERENCE_GRAMS && (
              <EmissionsCard
                percentLower={percentLower}
                partial={notIncluded > 0}
                onInfo={() => setShowCarSheet(true)}
              />
            )}
            </div>
            <ul className="today__recorded">
              {travelled.map((journey) => (
                <li key={journey._id}>
                  <RecordedJourneyRow journey={journey} href={`/journeys/${journey._id}`} />
                </li>
              ))}
            </ul>
            
            <Link className="today__source" to="/emissions">
              <span
                className="today__source-icon"
                aria-hidden="true"
                style={{ maskImage: `url("${infoIcon}")`, WebkitMaskImage: `url("${infoIcon}")` }}
              />
              <span className="today__source-text">
              {notIncluded > 0
                ? `${notIncluded === 1 ? '1 journey' : `${notIncluded} journeys`} without a distance ${
                    notIncluded === 1 ? 'isn’t' : 'aren’t'
                  } included · How we calculate emissions`
                : `Estimated · ${EMISSION_SOURCE} · How we calculate emissions`}
              </span>
              <img src={chevronRight} alt="" width={6} height={11} />
            </Link>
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
          </>
        )}
      </main>

      {showCarSheet && (
        <CarReferenceSheet
          distanceKm={countedKm}
          grams={countedGrams}
          partial={notIncluded > 0}
          onClose={() => setShowCarSheet(false)}
        />
      )}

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
