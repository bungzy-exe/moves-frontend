import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { listPlanned } from '../api/journeys'
import { listUsualJourneys } from '../api/usualJourneys'
import chevronLeft from '../assets/icon-chevron-left.svg'
import chevronRight from '../assets/icon-chevron-right.svg'
import clockIcon from '../assets/icon-clock.svg'
import Banner from '../components/Banner'
import TabBar from '../components/TabBar'
import { formatShortDay } from '../data/days'
import { formatKm, journeyDistance } from '../data/distance'
import { modeInfo } from '../data/modes'
import { upcomingEntries, type UpcomingEntry } from '../data/upcoming'
import './DaysToRecordPage.css'

function detail(entry: UpcomingEntry) {
  const parts = [formatShortDay(entry.date)]
  if (entry.startTime) parts.push(entry.startTime)
  parts.push(entry.legs.map((leg) => modeInfo(leg.mode).label).join(' + '))
  const km = journeyDistance(entry)
  if (km !== null) parts.push(formatKm(km))
  return parts.join(' · ')
}

export default function UpcomingPage() {
  const navigate = useNavigate()
  const [entries, setEntries] = useState<UpcomingEntry[] | null>(null)
  const [unreachable, setUnreachable] = useState(false)

  useEffect(() => {
    let active = true
    Promise.all([listPlanned(), listUsualJourneys()]).then(([plans, usual]) => {
      if (!active) return
      if (plans.status === 'logged-out' || usual.status === 'logged-out') {
        navigate('/login', { replace: true })
      } else if (plans.status !== 'ok' || usual.status !== 'ok') {
        setUnreachable(true)
      } else {
        setEntries(upcomingEntries(plans.planned, usual.usualJourneys))
      }
    })
    return () => {
      active = false
    }
  }, [navigate])

  const onlyUsual =
    entries !== null && entries.length > 0 && entries.every((entry) => entry.kind === 'usual')
  const groups: { title: string; items: UpcomingEntry[] }[] = onlyUsual
    ? [{ title: 'Next 7 days', items: entries }]
    : [...new Set((entries ?? []).map((entry) => entry.date))].map((date) => {
        const items = (entries ?? []).filter((entry) => entry.date === date)
        return { title: `${formatShortDay(date)} · ${items.length}`, items }
      })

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

        {entries !== null && entries.length === 0 && (
          <p className="days-to-record__count">Nothing scheduled yet.</p>
        )}

        {groups.map((group) => (
          <section key={group.title} className="days-to-record__group">
            <h2 className="days-to-record__label">{group.title}</h2>
            <ul className="days-to-record__list">
              {group.items.map((entry) => (
                <li key={entry.key}>
                  <Link className="days-to-record__day days-to-record__day--later" to={entry.href}>
                    <img src={clockIcon} alt="" width={20} height={20} />
                    <span className="days-to-record__text">
                      <span className="days-to-record__date">
                        {entry.fromName} → {entry.toName}
                      </span>
                      <span className="days-to-record__meta">
                        <span className={`days-to-record__tag days-to-record__tag--${entry.kind}`}>
                          {entry.kind === 'planned' ? 'Planned' : 'Usual'}
                        </span>
                        <span className="days-to-record__detail">{detail(entry)}</span>
                      </span>
                    </span>
                    <img src={chevronRight} alt="" width={6} height={11} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}

        {onlyUsual && (
          <Link className="days-to-record__link" to="/me">
            Manage usual journeys in Me
          </Link>
        )}
      </main>

      <TabBar />
    </div>
  )
}