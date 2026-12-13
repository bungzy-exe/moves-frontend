import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { listMissingDays, setNoTravel, toDateKey, type MissingDay } from '../api/journeys'
import chevronLeft from '../assets/icon-chevron-left.svg'
import chevronRight from '../assets/icon-chevron-right.svg'
import clockIcon from '../assets/icon-clock.svg'
import Banner from '../components/Banner'
import Button from '../components/Button'
import TabBar from '../components/TabBar'
import Toast from '../components/Toast'
import { formatDayTitle } from '../data/days'
import './DaysToRecordPage.css'

type ToastState = { message: string; undoNoTravel?: string }

function dayDetail(day: MissingDay) {
  const toAnswer = `${day.toAnswer} ${day.toAnswer === 1 ? 'journey' : 'journeys'} to answer`
  if (day.recorded > 0) return `Partly recorded · ${day.recorded} recorded, ${day.toAnswer} to answer`
  if (day.toAnswer === 0) return 'Not recorded · no usual journeys this day'
  return `Not recorded · ${toAnswer}`
}

export default function DaysToRecordPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [days, setDays] = useState<MissingDay[] | null>(null)
  const [unreachable, setUnreachable] = useState(false)
  const [toast, setToast] = useState<ToastState | null>(() => {
    const state = location.state as { toast?: string; undoNoTravel?: string } | null
    return state?.toast ? { message: state.toast, undoNoTravel: state.undoNoTravel } : null
  })

  const load = useCallback(async () => {
    const result = await listMissingDays(toDateKey(new Date()))
    if (result.status === 'logged-out') {
      navigate('/login', { replace: true })
      return
    }
    if (result.status !== 'ok') {
      setUnreachable(true)
      return
    }
    setUnreachable(false)
    setDays([...result.days].sort((a, b) => b.date.localeCompare(a.date)))
  }, [navigate])

  useEffect(() => {
    let active = true
    listMissingDays(toDateKey(new Date())).then((result) => {
      if (!active) return
      if (result.status === 'logged-out') navigate('/login', { replace: true })
      else if (result.status !== 'ok') setUnreachable(true)
      else setDays([...result.days].sort((a, b) => b.date.localeCompare(a.date)))
    })
    return () => {
      active = false
    }
  }, [navigate])

  useEffect(() => {
    if (!toast) return
    window.history.replaceState({}, '')
    const timer = setTimeout(() => setToast(null), toast.undoNoTravel ? 8000 : 4000)
    return () => clearTimeout(timer)
  }, [toast])

  async function handleUndo(date: string) {
    setToast(null)
    const result = await setNoTravel(date, false)
    if (result === 'logged-out') {
      navigate('/login', { replace: true })
      return
    }
    if (result !== 'ok') {
      setToast({ message: 'Couldn’t undo. Check your connection and try again.' })
      return
    }
    await load()
  }

  return (
    <div className="days-to-record">
      <header className="days-to-record__bar">
        <button
          type="button"
          className="days-to-record__back"
          aria-label="Back to Today"
          onClick={() => navigate('/today')}
        >
          <img src={chevronLeft} alt="" width={24} height={24} />
        </button>
        <h1 className="days-to-record__heading">Days to record</h1>
      </header>

      <main className="days-to-record__content days-to-record__content--days">
        {unreachable && (
          <Banner title="Couldn’t load your days" body="Check your connection and try again." />
        )}

        {days !== null && days.length > 0 && (
          <>
            <p className="days-to-record__count">
              {days.length} {days.length === 1 ? 'day' : 'days'} · newest first
            </p>
            <ul className="days-to-record__list">
              {days.map((day) => (
                <li key={day.date}>
                  <Link className="days-to-record__day days-to-record__day--later" to={`/days/${day.date}`}>
                    <img src={clockIcon} alt="" width={20} height={20} />
                    <span className="days-to-record__text">
                      <span className="days-to-record__date">{formatDayTitle(day.date)}</span>
                      <span className="days-to-record__detail">{dayDetail(day)}</span>
                    </span>
                    <img src={chevronRight} alt="" width={6} height={11} />
                  </Link>
                </li>
              ))}
            </ul>
            <p className="days-to-record__note">
              A day leaves this list once all its usual journeys are answered, or when you say you
              didn’t travel that day.
            </p>
          </>
        )}

        {days !== null && days.length === 0 && (
          <div className="days-to-record__empty">
            <h2 className="days-to-record__empty-title">Every day is recorded</h2>
            <p className="days-to-record__empty-body">
              Nothing left to answer from the past week. New days show up here if you miss one.
            </p>
            <Button variant="neutral" href="/today">
              Back to Today
            </Button>
          </div>
        )}
      </main>

      {toast && (
        <Toast
          message={toast.message}
          actionLabel={toast.undoNoTravel ? 'Undo' : undefined}
          onAction={
            toast.undoNoTravel ? () => handleUndo(toast.undoNoTravel as string) : undefined
          }
        />
      )}

      <TabBar />
    </div>
  )
}
