import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router'
import {
  answerUsualJourney,
  confirmJourney,
  deleteJourney,
  listJourneys,
  restoreJourney,
  setNoTravel,
  type Journey,
  type UsualAnswer,
} from '../api/journeys'
import { listUsualJourneys, type UsualJourney } from '../api/usualJourneys'
import chevronDown from '../assets/icon-chevron-down.svg'
import chevronLeft from '../assets/icon-chevron-left.svg'
import chevronRight from '../assets/icon-chevron-right.svg'
import infoIcon from '../assets/icon-info.svg'
import plusWhiteIcon from '../assets/icon-plus-white.svg'
import AnswerCard from '../components/AnswerCard'
import Banner from '../components/Banner'
import Button from '../components/Button'
import DateSheet from '../components/DateSheet'
import PlannedAnswerCard from '../components/PlannedAnswerCard'
import RecordedJourneyRow from '../components/RecordedJourneyRow'
import TabBar from '../components/TabBar'
import Toast from '../components/Toast'
import { dayPath, formatDayTitle, formatShortDay, isPastDateKey, usualJourneysOn } from '../data/days'
import './PastDayPage.css'

type ToastState = { message: string; undoId?: string; restoreId?: string }
type AnswerState = { id: string; answer: UsualAnswer }

function byStartTime(a: { startTime: string | null }, b: { startTime: string | null }) {
  return (a.startTime ?? '99:99').localeCompare(b.startTime ?? '99:99')
}

function routeName(journey: UsualJourney) {
  return `${journey.fromPlaceId.name} → ${journey.toPlaceId.name}`
}

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? '' : 's'}`
}

function caughtUpText(usualCount: number) {
  if (usualCount === 0) return 'Your journeys for this day are recorded.'
  if (usualCount === 1) return 'The usual journey for this day is answered.'
  if (usualCount === 2) return 'Both usual journeys for this day are answered.'
  return `All ${usualCount} usual journeys for this day are answered.`
}

export default function PastDayPage() {
  const { date } = useParams()
  if (!isPastDateKey(date)) return <Navigate to="/today" replace />
  return <PastDay key={date} date={date} />
}

function PastDay({ date }: { date: string }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [usuals, setUsuals] = useState<UsualJourney[] | null>(null)
  const [recorded, setRecorded] = useState<Journey[] | null>(null)
  const [plannedOnDay, setPlannedOnDay] = useState<Journey[]>([])
  const [planBusy, setPlanBusy] = useState<string | null>(null)
  const [noTravel, setNoTravelState] = useState(false)
  const [answeredHere, setAnsweredHere] = useState(
    () => (location.state as { toast?: string } | null)?.toast !== undefined,
  )
  const [unreachable, setUnreachable] = useState(false)
  const [saving, setSaving] = useState<AnswerState | null>(null)
  const [failed, setFailed] = useState<AnswerState | null>(null)
  const [dayBusy, setDayBusy] = useState(false)
  const [dayFailed, setDayFailed] = useState(false)
  const [choosingDate, setChoosingDate] = useState(false)
  const [toast, setToast] = useState<ToastState | null>(() => {
    const state = location.state as { toast?: string; restoreId?: string; deleteId?: string } | null
    return state?.toast
      ? { message: state.toast, restoreId: state.restoreId, undoId: state.deleteId }
      : null
  })

  const reloadDay = useCallback(async () => {
    const result = await listJourneys(date)
    if (result.status === 'ok') {
      setRecorded(result.journeys)
      setPlannedOnDay(result.planned)
      setNoTravelState(result.noTravel)
    }
    return result.status
  }, [date])

  useEffect(() => {
    let active = true
    listUsualJourneys().then((result) => {
      if (!active) return
      if (result.status === 'logged-out') navigate('/login', { replace: true })
      else if (result.status !== 'ok') setUnreachable(true)
      else setUsuals(result.usualJourneys)
    })
    listJourneys(date).then((result) => {
      if (!active) return
      if (result.status === 'logged-out') navigate('/login', { replace: true })
      else if (result.status !== 'ok') setUnreachable(true)
      else {
        setRecorded(result.journeys)
        setPlannedOnDay(result.planned)
        setNoTravelState(result.noTravel)
      }
    })
    return () => {
      active = false
    }
  }, [date, navigate])

  useEffect(() => {
    if (!toast) return
    window.history.replaceState({}, '')
    const timer = setTimeout(() => setToast(null), toast.undoId || toast.restoreId ? 8000 : 4000)
    return () => clearTimeout(timer)
  }, [toast])

  const loaded = usuals !== null && recorded !== null
  const dayJourneys = recorded ?? []
  const usualOnDay = usualJourneysOn(usuals ?? [], date)
  const answeredIds = new Set(
    [...dayJourneys, ...plannedOnDay].map((journey) => journey.usualJourneyId),
  )
  const open = usualOnDay.filter((journey) => !answeredIds.has(journey._id)).sort(byStartTime)
  const travelled = dayJourneys.filter((journey) => journey.source !== 'skipped').sort(byStartTime)
  const skipped = dayJourneys.filter((journey) => journey.source === 'skipped')
  const nothingYet = dayJourneys.length === 0
  const caughtUp = loaded && !noTravel && open.length === 0 && !nothingYet
  const showList = open.length > 0 && !answeredHere && travelled.length > 0
  const showSummary = !showList && !noTravel && !nothingYet
  const canSayNoTravel = !noTravel && nothingYet

  let intro: string | null = null
  if (loaded && !noTravel && !caughtUp) {
    const remaining = open.length === 1 ? 'usual journey' : 'usual journeys'
    if (nothingYet && open.length > 0) {
      intro = 'This day isn’t recorded yet. Answer each usual journey, add one, or say you didn’t travel that day.'
    } else if (nothingYet) {
      intro = 'This day isn’t recorded yet. Add a journey, or say you didn’t travel that day.'
    } else if (showList) {
      intro = `Partly recorded. Answer the remaining ${remaining}, or add one.`
    } else {
      intro = `Answer the remaining ${remaining}, or add one.`
    }
  }

  const summary = [
    `${plural(travelled.length, 'journey')} recorded`,
    skipped.length > 0 ? `${skipped.length} skipped` : null,
    'View in Review',
  ]
    .filter(Boolean)
    .join(' · ')

  async function handleAnswer(journey: UsualJourney, answer: UsualAnswer) {
    setSaving({ id: journey._id, answer })
    setFailed(null)
    const result = await answerUsualJourney(journey._id, date, answer)
    setSaving(null)

    if (result.status === 'ok') {
      setAnsweredHere(true)
      setRecorded((current) => [...(current ?? []), result.journey])
      const message =
        answer === 'usual'
          ? `${routeName(journey)} recorded as usual`
          : `${routeName(journey)} skipped`
      setToast({ message, undoId: result.journey._id })
      return
    }
    if (result.status === 'logged-out') {
      navigate('/login', { replace: true })
      return
    }
    if (result.status === 'already-answered') {
      await reloadDay()
      return
    }
    setFailed({ id: journey._id, answer })
  }

  async function handleRestore(id: string) {
    setToast(null)
    const result = await restoreJourney(id)
    if (result.status === 'ok') {
      await reloadDay()
      return
    }
    if (result.status === 'logged-out') {
      navigate('/login', { replace: true })
      return
    }
    if (result.status === 'already-answered') {
      setToast({ message: 'This journey already has an answer for that day.' })
      return
    }
    setToast({ message: 'Couldn’t undo. Check your connection and try again.' })
  }

  async function handleUndo(id: string) {
    setToast(null)
    const result = await deleteJourney(id)
    if (result === 'ok' || result === 'not-found') {
      setRecorded((current) => (current ?? []).filter((journey) => journey._id !== id))
      return
    }
    if (result === 'logged-out') {
      navigate('/login', { replace: true })
      return
    }
    setToast({ message: 'Couldn’t undo. Check your connection and try again.' })
  }

  async function handleAsPlanned(journey: Journey) {
    setPlanBusy(journey._id)
    const result = await confirmJourney(journey._id)
    if (result.status === 'ok') {
      await reloadDay()
      setAnsweredHere(true)
      setToast({ message: 'Recorded as planned' })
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
      setPlannedOnDay((current) => current.filter((item) => item._id !== journey._id))
      setToast({ message: 'Plan removed', restoreId: journey._id })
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
    const result = await setNoTravel(date, value)
    if (result === 'logged-out') {
      navigate('/login', { replace: true })
      return
    }
    if (result === 'ok' && value) {
      navigate('/days', {
        replace: true,
        state: { toast: `${formatShortDay(date)} marked as no travel`, undoNoTravel: date },
      })
      return
    }
    if (result === 'unreachable') setDayFailed(true)
    await reloadDay()
    setDayBusy(false)
  }

  return (
    <div className="past-day">
      <header className="past-day__bar">
        <button
          type="button"
          className="past-day__back"
          aria-label="Back to days to record"
          onClick={() => navigate('/days')}
        >
          <img src={chevronLeft} alt="" width={24} height={24} />
        </button>
        <h1 className="past-day__heading">
          <button
            type="button"
            className="past-day__date"
            aria-haspopup="dialog"
            onClick={() => setChoosingDate(true)}
          >
            {formatDayTitle(date)}
            <img src={chevronDown} alt="" width={16} height={16} />
          </button>
        </h1>
      </header>
      {choosingDate && (
        <DateSheet
          open
          value={date}
          onClose={() => setChoosingDate(false)}
          onDone={(picked) => {
            setChoosingDate(false)
            if (picked !== date) navigate(dayPath(picked))
          }}
        />
      )}

      <main className="past-day__content">
        {unreachable && (
          <Banner title="Couldn’t load this day" body="Check your connection and try again." />
        )}
        {dayFailed && (
          <Banner title="Couldn’t save your day" body="Check your connection and try again." />
        )}

        {caughtUp && (
          <div className="past-day__caught-up">
            <h2 className="past-day__title">You’re all caught up</h2>
            <p className="past-day__intro">
              {caughtUpText(usualOnDay.length)} Travelled somewhere else too? Add it below.
            </p>
          </div>
        )}

        {noTravel && (
          <div className="past-day__caught-up">
            <h2 className="past-day__title">You didn’t travel this day</h2>
            <p className="past-day__intro">
              This day is recorded without journeys. Did travel after all? Add a journey, or undo.
            </p>
            <div>
              <Button variant="secondary" size="small" disabled={dayBusy} onClick={() => handleNoTravel(false)}>
                Undo
              </Button>
            </div>
          </div>
        )}

        {intro && <p className="past-day__intro">{intro}</p>}

        {plannedOnDay.length > 0 && (
          <section className="past-day__section" aria-labelledby="past-planned">
            <h2 className="past-day__label" id="past-planned">
              Planned · needs your answer · {plannedOnDay.length}
            </h2>
            {plannedOnDay.map((journey) => (
              <PlannedAnswerCard
                key={journey._id}
                journey={journey}
                busy={planBusy === journey._id}
                onAsPlanned={() => handleAsPlanned(journey)}
                onDidntTravel={() => handleDidntTravel(journey)}
              />
            ))}
          </section>
        )}

        {open.length > 0 && !noTravel && (
          <section className="past-day__section" aria-labelledby="past-needs-answer">
            <h2 className="past-day__label" id="past-needs-answer">
              Needs your answer · {open.length}
            </h2>
            {open.map((journey) => (
              <div key={journey._id} className="past-day__answer">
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
                  href={`/usual/${journey._id}?date=${date}`}
                  onAsUsual={() => handleAnswer(journey, 'usual')}
                  onSomethingElse={() => navigate(`/journeys/new?usual=${journey._id}&date=${date}`)}
                  onSkip={() => handleAnswer(journey, 'skipped')}
                />
              </div>
            ))}
          </section>
        )}

        {showList && (
          <section className="past-day__section" aria-labelledby="past-recorded">
            <h2 className="past-day__label" id="past-recorded">
              Recorded · {travelled.length}
            </h2>
            <ul className="past-day__recorded">
              {travelled.map((journey) => (
                <li key={journey._id}>
                  <RecordedJourneyRow journey={journey} href={`/journeys/${journey._id}`} />
                </li>
              ))}
            </ul>
          </section>
        )}

        {showSummary && (
          <Link className="past-day__summary" to="/review">
            <span
              className="past-day__summary-icon"
              aria-hidden="true"
              style={{ maskImage: `url("${infoIcon}")`, WebkitMaskImage: `url("${infoIcon}")` }}
            />
            <span>{summary}</span>
            <img src={chevronRight} alt="" width={6} height={11} />
          </Link>
        )}

        {loaded && (
          <div className={canSayNoTravel ? 'past-day__actions past-day__actions--row' : 'past-day__actions'}>
            <Button variant="neutral" size="small" icon={plusWhiteIcon} href={`/journeys/new?date=${date}`}>
              {caughtUp ? 'Add another journey' : 'Add journey'}
            </Button>
            {canSayNoTravel && (
              <button
                type="button"
                className="past-day__no-travel"
                disabled={dayBusy}
                onClick={() => handleNoTravel(true)}
              >
                {dayBusy ? 'Saving…' : 'I didn’t travel that day'}
              </button>
            )}
          </div>
        )}
      </main>

      {toast && (
        <Toast
          message={toast.message}
          actionLabel={toast.undoId || toast.restoreId ? 'Undo' : undefined}
          onAction={
            toast.undoId
              ? () => handleUndo(toast.undoId as string)
              : toast.restoreId
                ? () => handleRestore(toast.restoreId as string)
                : undefined
          }
        />
      )}

      <TabBar />
    </div>
  )
}
