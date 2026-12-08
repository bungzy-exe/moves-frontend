import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { loadCurrentUser } from '../api/auth'
import { listJourneyRange, toDateKey, type Journey } from '../api/journeys'
import { listUsualJourneys, type UsualJourney } from '../api/usualJourneys'
import chevronLeft from '../assets/icon-chevron-left.svg'
import Banner from '../components/Banner'
import RecordedJourneyRow from '../components/RecordedJourneyRow'
import Toast from '../components/Toast'
import { isValidDateKey, parseDateKey } from '../data/days'
import { addDays, summariseWeek, weekKg, weekStartOf, type WeekDay } from '../data/week'
import './ReviewPage.css'
import './ReviewJourneysPage.css'

type Data = { journeys: Journey[]; noTravelDates: string[]; usual: UsualJourney[]; joined: string }

function headerDate(date: string) {
  const value = parseDateKey(date)
  return `${value.toLocaleDateString('en-GB', { weekday: 'short' })} ${value.getDate()} ${value.toLocaleDateString('en-GB', { month: 'short' })}`
}

function dayTotal(day: WeekDay) {
  if (day.status === 'today') return `${weekKg(day.grams)} kg so far`
  if (day.status === 'no-travel') return '0 kg'
  if (day.status === 'no-estimate') return 'not included'
  if (day.legsWithoutDistance > 0) return `at least ${weekKg(day.grams)} kg`
  return `${weekKg(day.grams)} kg`
}

export default function ReviewJourneysPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const [today] = useState(() => toDateKey(new Date()))
  const requested = searchParams.get('week')
  const start = requested && isValidDateKey(requested) ? weekStartOf(requested) : weekStartOf(today)
  const [data, setData] = useState<Data | null>(null)
  const [failed, setFailed] = useState(false)
  const [toast, setToast] = useState<string | null>(
    () => (location.state as { toast?: string } | null)?.toast ?? null,
  )

  useEffect(() => {
    let active = true
    Promise.all([loadCurrentUser(), listUsualJourneys(), listJourneyRange(start, addDays(start, 6))]).then(
      ([user, usual, range]) => {
        if (!active) return
        if (user.status === 'logged-out' || usual.status === 'logged-out' || range.status === 'logged-out') {
          navigate('/login', { replace: true })
          return
        }
        if (user.status !== 'ok' || usual.status !== 'ok' || range.status !== 'ok') {
          setFailed(true)
          return
        }
        setData({
          journeys: range.journeys,
          noTravelDates: range.noTravelDates,
          usual: usual.usualJourneys,
          joined: user.user.createdAt ? toDateKey(new Date(user.user.createdAt)) : today,
        })
      },
    )
    return () => {
      active = false
    }
  }, [start, today, navigate])

  useEffect(() => {
    if (!toast) return
    window.history.replaceState({}, '')
    const timer = setTimeout(() => setToast(null), 4000)
    return () => clearTimeout(timer)
  }, [toast])

  const week = data ? summariseWeek(start, today, data.joined, data.journeys, data.noTravelDates, data.usual) : null
  const shown = week ? week.days.filter((day) => day.status !== 'future' && day.status !== 'before') : []
  const listPath = `/review/journeys?week=${start}`
  const backPath = start === weekStartOf(today) ? '/review' : `/review?week=${start}`

  return (
    <div className="review-list">
      <header className="review-list__bar">
        <button type="button" className="review__icon-button" aria-label="Back to Review" onClick={() => navigate(backPath)}>
          <img src={chevronLeft} alt="" width={24} height={24} />
        </button>
        <h1 className="review-list__heading">
          {start === weekStartOf(today) ? 'Journeys this week' : 'Journeys in this week'}
        </h1>
      </header>

      <main className="review-list__content">
        {failed && <Banner title="Can’t reach your journal" body="Nothing is lost. Check your connection and try again." />}

        {week && (
          <>
            <p className="review-list__intro">
              {headerDate(start)} – {headerDate(addDays(start, 6))} ·{' '}
              {week.travelled.length} recorded {week.travelled.length === 1 ? 'journey' : 'journeys'}, oldest first.
              {week.travelled.length > 0 ? ' Tap a journey for its details.' : ''}
            </p>

            {shown.map((day) => (
              <section key={day.date} className="review-list__day" aria-label={headerDate(day.date)}>
                <div className="review-list__day-head">
                  <h2 className="review-list__day-title">
                    {headerDate(day.date)}
                    {day.status === 'today' ? ' · today' : ''}
                  </h2>
                  {(day.travelled.length > 0 || day.status === 'no-travel') && (
                    <span className="review-list__day-total">{dayTotal(day)}</span>
                  )}
                </div>
                {day.status === 'not-recorded' && (
                  <p className="review-list__empty">Not recorded. Not included, and not zero.</p>
                )}
                {day.status === 'no-travel' && (
                  <p className="review-list__empty">No journeys. You said you didn’t travel.</p>
                )}
                {day.status === 'today' && day.travelled.length === 0 && (
                  <p className="review-list__empty">Nothing recorded yet today.</p>
                )}
                {day.travelled.length > 0 && (
                  <ul className="review-list__rows">
                    {day.travelled.map((journey) => (
                      <li key={journey._id}>
                        <RecordedJourneyRow
                          journey={journey}
                          href={`/journeys/${journey._id}`}
                          linkState={{ backTo: listPath }}
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </>
        )}
      </main>

      {toast && <Toast message={toast} />}
    </div>
  )
}
