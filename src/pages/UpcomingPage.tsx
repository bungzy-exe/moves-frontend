import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { listPlanned, type Journey } from '../api/journeys'
import chevronLeft from '../assets/icon-chevron-left.svg'
import chevronRight from '../assets/icon-chevron-right.svg'
import clockIcon from '../assets/icon-clock.svg'
import Banner from '../components/Banner'
import TabBar from '../components/TabBar'
import { formatShortDay } from '../data/days'
import { formatKm, journeyDistance } from '../data/distance'
import { modeInfo } from '../data/modes'
import './DaysToRecordPage.css'

function detail(journey: Journey) {
  const parts = ['Planned', formatShortDay(journey.date)]
  if (journey.startTime) parts.push(journey.startTime)
  parts.push(journey.legs.map((leg) => modeInfo(leg.mode).label).join(' + '))
  const km = journeyDistance(journey)
  if (km !== null) parts.push(formatKm(km))
  return parts.join(' · ')
}

export default function UpcomingPage() {
  const navigate = useNavigate()
  const [planned, setPlanned] = useState<Journey[] | null>(null)
  const [unreachable, setUnreachable] = useState(false)

  useEffect(() => {
    let active = true
    listPlanned().then((result) => {
      if (!active) return
      if (result.status === 'logged-out') navigate('/login', { replace: true })
      else if (result.status !== 'ok') setUnreachable(true)
      else setPlanned(result.planned)
    })
    return () => {
      active = false
    }
  }, [navigate])

  const dates = [...new Set((planned ?? []).map((journey) => journey.date))]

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
        <h1 className="days-to-record__heading">Upcoming journeys</h1>
      </header>

      <main className="days-to-record__content">
        {unreachable && (
          <Banner title="Couldn’t load your plans" body="Check your connection and try again." />
        )}

        <p className="days-to-record__note">
          See what is already scheduled. To plan a journey, use Add journey on Today and choose a
          future date. Nothing here is counted until the day comes and you answer.
        </p>

        {planned !== null && planned.length === 0 && (
          <p className="days-to-record__count">Nothing planned yet.</p>
        )}

        {dates.map((date) => {
          const items = (planned ?? []).filter((journey) => journey.date === date)
          return (
            <section key={date} className="days-to-record__group">
              <h2 className="days-to-record__count">
                {formatShortDay(date)} · {items.length}
              </h2>
              <ul className="days-to-record__list">
                {items.map((journey) => (
                  <li key={journey._id}>
                    <Link className="days-to-record__day" to={`/journeys/${journey._id}`}>
                      <img src={clockIcon} alt="" width={24} height={24} />
                      <span className="days-to-record__text">
                        <span className="days-to-record__date">
                          {journey.fromName} → {journey.toName}
                        </span>
                        <span className="days-to-record__detail">{detail(journey)}</span>
                      </span>
                      <img src={chevronRight} alt="" width={6} height={11} />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
      </main>

      <TabBar />
    </div>
  )
}