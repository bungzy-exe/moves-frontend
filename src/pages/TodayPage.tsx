import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { getCurrentUser } from '../api/auth'
import { listUsualJourneys, type UsualJourney } from '../api/usualJourneys'
import clockIcon from '../assets/icon-clock.svg'
import plusWhiteIcon from '../assets/icon-plus-white.svg'
import AppBar from '../components/AppBar'
import Banner from '../components/Banner'
import Button from '../components/Button'
import TabBar from '../components/TabBar'
import UsualJourneyCard from '../components/UsualJourneyCard'
import type { Day } from '../data/modes'
import './TodayPage.css'

const WEEKDAYS: Day[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']

function twoDigits(value: number) {
  return String(value).padStart(2, '0')
}

function formatDate(date: Date) {
  const weekday = date.toLocaleDateString('en-GB', { weekday: 'long' })
  const month = date.toLocaleDateString('en-GB', { month: 'long' })
  return `${weekday}, ${date.getDate()} ${month}`
}

export default function TodayPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState<string | null>(null)
  const [journeys, setJourneys] = useState<UsualJourney[] | null>(null)
  const [unreachable, setUnreachable] = useState(false)
  const [now, setNow] = useState(new Date())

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
  }, [navigate])

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30 * 1000)
    return () => clearInterval(timer)
  }, [])

  const nowTime = `${twoDigits(now.getHours())}:${twoDigits(now.getMinutes())}`
  const today = WEEKDAYS[now.getDay()]

  const laterToday = (journeys ?? [])
    .filter((journey) => journey.days.length === 0 || journey.days.includes(today))
    .filter((journey) => journey.startTime === null || journey.startTime > nowTime)
    .sort((a, b) => (a.startTime ?? '99:99').localeCompare(b.startTime ?? '99:99'))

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

        <p className="today__empty">
          Nothing recorded yet today. A usual journey asks how it went once its usual arrival time has
          passed.
        </p>
      </main>

      <TabBar />
    </div>
  )
}