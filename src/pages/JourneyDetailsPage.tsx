import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { deleteJourney, confirmJourney, getJourney, setLegDistance, type Journey } from '../api/journeys'
import chevronLeft from '../assets/icon-chevron-left.svg'
import infoIcon from '../assets/icon-info.svg'
import trashIcon from '../assets/icon-trash.svg'
import Banner from '../components/Banner'
import Button from '../components/Button'
import CalculationSheet from '../components/CalculationSheet'
import ConfirmDialog from '../components/ConfirmDialog'
import DistanceSheet from '../components/DistanceSheet'
import Toast from '../components/Toast'
import { dayPath } from '../data/days'
import { toDateKey } from '../api/journeys'
import { addMinutes, formatNumber, legCo2Line, legStartTimes, MODE_COLORS, ZERO_MODES } from '../data/legs'
import { journeyDistance } from '../data/distance'
import {
  carGrams,
  EMISSION_SOURCE,
  formatKg,
  GRAMS_PER_KM,
  journeyGrams,
  legGrams,
  legFactor,
  legPeople,
  PROVISIONAL_MODES,
} from '../data/emissions'
import { dominantMode, modeInfo, type Mode } from '../data/modes'
import TravellerBadge from '../components/TravellerBadge'
import './JourneyDetailsPage.css'

type SavedLeg = Journey['legs'][number]

const SHARED_MODES: Mode[] = ['bus', 'train', 'tram']

function shortDate(value: string) {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
}

function joinWords(words: string[]) {
  if (words.length <= 1) return words.join('')
  return `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`
}

function capitalise(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function dayWord(journey: Journey) {
  return dayPath(journey.date) === '/today' ? 'today' : 'that day'
}

function sourceSuffix(journey: Journey) {
  if (journey.source === 'usual') return 'usual journey, recorded as usual'
  if (journey.source === 'changed') return `usual journey, changed for ${dayWord(journey)}`
  return 'added'
}

function comparisonSubtitle(legs: SavedLeg[]) {
  const modes = [...new Set(legs.map((leg) => leg.mode))]
  if (modes.length === 1 && modes[0] === 'walk') return 'A walk without exhaust'
  if (modes.length === 1 && modes[0] === 'bike') return 'A ride without exhaust'
  const parts: string[] = []
  const zero = modes.filter((mode) => ZERO_MODES.includes(mode)).map((mode) => modeInfo(mode).label)
  const shared = modes
    .filter((mode) => SHARED_MODES.includes(mode))
    .map((mode) => modeInfo(mode).label.toLowerCase())
  if (zero.length > 0) parts.push(`${joinWords(zero)}: no exhaust.`)
  if (shared.length > 0) parts.push(`${capitalise(joinWords(shared))}: emissions shared.`)
  return parts.join(' ')
}

function legSourceLine(leg: SavedLeg, journey: Journey) {
  const parts: string[] = []
  if (leg.distanceSource === 'entered') parts.push('Entered by you')
  if (leg.distanceSource === 'estimated') parts.push('Distance estimated')
  if (leg.distanceSource === 'calculated') parts.push('Distance calculated')
  if (parts.length === 0 && journey.source === 'usual') parts.push('From your usual journey')
  if (leg.distanceKm === null && leg.durationMin !== null) parts.push('Time entered by you')
  if (PROVISIONAL_MODES.includes(leg.mode) && leg.distanceKm !== null) {
    parts.push('factor is a project estimate')
  }
  return parts.join(' · ')
}

export default function JourneyDetailsPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const [journey, setJourney] = useState<Journey | null>(null)
  const [backTo] = useState(() => (location.state as { backTo?: string } | null)?.backTo ?? null)
  const [todayKey] = useState(() => toDateKey(new Date()))
  const [distanceLeg, setDistanceLeg] = useState<string | null>(null)
  const [distanceSaving, setDistanceSaving] = useState(false)
  const [distanceFailed, setDistanceFailed] = useState(false)
  const [failed, setFailed] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [deleteFailed, setDeleteFailed] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [confirmFailed, setConfirmFailed] = useState(false)
  const [showCalculation, setShowCalculation] = useState(false)
  const [toast, setToast] = useState<string | null>(
    () => (location.state as { toast?: string } | null)?.toast ?? null,
  )

  useEffect(() => {
    if (!id) return
    let active = true
    getJourney(id).then((result) => {
      if (!active) return
      if (result.status === 'ok' && result.journey.source !== 'skipped') setJourney(result.journey)
      else if (result.status === 'logged-out') navigate('/login', { replace: true })
      else if (result.status === 'unreachable') setFailed(true)
      else navigate('/today', { replace: true })
    })
    return () => {
      active = false
    }
  }, [id, navigate])

  useEffect(() => {
    if (!toast) return
    window.history.replaceState({}, '')
    const timer = setTimeout(() => setToast(null), 4000)
    return () => clearTimeout(timer)
  }, [toast])

  async function handleDistance(distanceKm: number) {
    if (!id || !distanceLeg) return
    setDistanceSaving(true)
    setDistanceFailed(false)
    const result = await setLegDistance(id, distanceLeg, distanceKm)
    setDistanceSaving(false)
    if (result.status === 'ok') {
      setJourney(result.journey)
      setDistanceLeg(null)
      setToast('Distance added. This transport now counts.')
      return
    }
    if (result.status === 'logged-out') {
      navigate('/login', { replace: true })
      return
    }
    setDistanceFailed(true)
  }

  async function handleDelete() {
    if (!id) return
    setConfirmingDelete(false)
    setDeleteFailed(false)
    const result = await deleteJourney(id)
    if (result === 'ok' || result === 'not-found') {
      navigate(journey?.planned || !journey ? '/today' : dayPath(journey.date), {
        replace: true,
        state: { toast: journey?.planned ? 'Plan removed' : 'Journey deleted', restoreId: id },
      })
      return
    }
    if (result === 'logged-out') {
      navigate('/login', { replace: true })
      return
    }
    setDeleteFailed(true)
  }

  async function handleConfirm() {
    if (!id) return
    setConfirming(true)
    setConfirmFailed(false)
    const result = await confirmJourney(id)
    setConfirming(false)
    if (result.status === 'ok') {
      navigate('/today', { replace: true, state: { toast: 'Journey recorded', unconfirmId: id } })
      return
    }
    if (result.status === 'logged-out') {
      navigate('/login', { replace: true })
      return
    }
    setConfirmFailed(true)
  }

  const bar = (
    <header className="journey-details__bar">
      <button
        type="button"
        className="journey-details__back"
        aria-label={
          backTo ? 'Back' : journey && dayPath(journey.date) !== '/today' ? 'Back to this day' : 'Back to Today'
        }
        onClick={() =>
          navigate(
            backTo ??
              (journey?.planned && journey.date > toDateKey(new Date())
                ? '/upcoming'
                : journey
                  ? dayPath(journey.date)
                  : '/today'),
          )
        }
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

  if (journey.planned && journey.date === todayKey) {
    const todayKm = journeyDistance(journey)
    const todayGrams = journeyGrams(journey.legs)
    const todayStarts = legStartTimes(journey.startTime, journey.legs)
    const only = journey.legs.length === 1 ? journey.legs[0] : null
    let estimate = 'CO₂e appears once the plan has a distance.'
    if (todayGrams !== null) {
      let how = ''
      if (only && legFactor(only) > 0 && only.distanceKm !== null) {
        const people = legPeople(only)
        const who = people > 1 ? ` ÷ ${people} people` : only.mode === 'car' ? ', one person' : ''
        const kind =
          only.mode === 'car'
            ? only.carType === 'electric'
              ? ', electric car'
              : ', combustion engine car assumed'
            : ''
        how = ` (${formatNumber(only.distanceKm)} km × ${formatNumber(legFactor(only))} g${who}${kind})`
      }
      estimate = `Estimated CO₂e if you travel as planned: ${formatKg(todayGrams)}${how}.`
    }

    return (
      <main className="journey-details">
        {bar}

        <div className="journey-details__content">
          {deleteFailed && (
            <Banner title="Couldn’t remove this plan" body="Check your connection and try again." />
          )}

          <div className="journey-details__intro">
            <p className="journey-details__meta">
              Today · planned{journey.startTime ? `, starting ${journey.startTime}` : ''}
            </p>
            <h2 className="journey-details__title">
              {journey.fromName} → {journey.toName}
            </h2>
          </div>

          <dl className="journey-details__stats">
            <div>
              <dt className="sr-only">Distance</dt>
              <dd>
                <strong>{todayKm === null ? '—' : formatNumber(todayKm)}</strong> km
              </dd>
            </div>
          </dl>

          <p className="journey-details__note">{estimate}</p>

          <section className="journey-details__timeline" aria-label="Planned journey">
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
                const source = legSourceLine(leg, journey)
                return (
                  <li key={leg._id} className="journey-details__leg">
                    <span className="journey-details__time">{todayStarts[index] ?? ''}</span>
                    <span
                      className="journey-details__line"
                      style={{ background: MODE_COLORS[leg.mode] }}
                    />
                    <img src={info.icon} alt="" width={22} height={22} />
                    <div className="journey-details__leg-text">
                      <p className="journey-details__leg-title">{headline}</p>
                      {journey.legs.length > 1 && (
                        <p className="journey-details__leg-line">
                          {leg.fromName} → {leg.toName}
                        </p>
                      )}
                      <p className="journey-details__leg-line">{legCo2Line(leg)}</p>
                      {source && <p className="journey-details__leg-source">{source}</p>}
                    </div>
                  </li>
                )
              })}
            </ol>
          </section>

          <button
            type="button"
            className="journey-details__source"
            onClick={() => setShowCalculation(true)}
          >
            <span
              className="journey-details__icon journey-details__icon--small"
              aria-hidden="true"
              style={{ maskImage: `url("${infoIcon}")`, WebkitMaskImage: `url("${infoIcon}")` }}
            />
            <span>Estimated · {EMISSION_SOURCE} · How we calculate emissions</span>
          </button>

          {confirmFailed && (
            <Banner title="Couldn’t save this journey" body="Check your connection and try again." />
          )}
          <Button disabled={confirming} onClick={handleConfirm}>
            {confirming ? 'Saving…' : 'As planned'}
          </Button>

          <div className="journey-details__actions">
            <Button variant="secondary" href={`/journeys/${journey._id}/edit`}>
              Edit plan
            </Button>
            <button
              type="button"
              className="journey-details__delete"
              aria-label="Remove plan"
              onClick={() => setConfirmingDelete(true)}
            >
              <img src={trashIcon} alt="" width={24} height={24} />
            </button>
          </div>
        </div>

        {toast && <Toast message={toast} />}

        {confirmingDelete && (
          <ConfirmDialog
            title="Remove this plan?"
            body="It disappears from your plans. You can undo this right after."
            cancelLabel="Keep it"
            confirmLabel="Remove"
            onCancel={() => setConfirmingDelete(false)}
            onConfirm={handleDelete}
          />
        )}
        {showCalculation && (
          <CalculationSheet legs={journey.legs} onClose={() => setShowCalculation(false)} />
        )}
      </main>
    )
  }

  if (journey.planned) {
    const planKm = journeyDistance(journey)
    const planMin = journey.legs.every((leg) => leg.durationMin !== null)
      ? journey.legs.reduce((sum, leg) => sum + (leg.durationMin ?? 0), 0)
      : null
    const planStarts = legStartTimes(journey.startTime, journey.legs)
    const planTotal = [
      planKm !== null ? `${formatNumber(planKm)} km` : null,
      planMin ? `${planMin} min` : null,
    ]
      .filter(Boolean)
      .join(' · ')

    return (
      <main className="journey-details">
        {bar}

        <div className="journey-details__content">
          {deleteFailed && (
            <Banner title="Couldn’t remove this plan" body="Check your connection and try again." />
          )}

          <div className="journey-details__intro">
            <p className="journey-details__meta">{shortDate(journey.date)} · planned journey</p>
            <h2 className="journey-details__title">
              {journey.fromName} → {journey.toName}
            </h2>
            <p className="journey-details__meta">
              Planned{journey.startTime ? ` · ${journey.startTime}` : ''}
            </p>
          </div>

          <section className="journey-details__plan" aria-label="Planned">
            <p className="journey-details__plan-label">Planned</p>
            <p className="journey-details__plan-total">{planTotal || 'Distance not set'}</p>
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
                return (
                  <li key={leg._id} className="journey-details__leg">
                    <span className="journey-details__time">{planStarts[index] ?? ''}</span>
                    <span
                      className="journey-details__line"
                      style={{ background: MODE_COLORS[leg.mode] }}
                    />
                    <img src={info.icon} alt="" width={22} height={22} />
                    <div className="journey-details__leg-text">
                      <p className="journey-details__leg-title">{headline}</p>
                      {journey.legs.length > 1 && (
                        <p className="journey-details__leg-line">
                          {leg.fromName} → {leg.toName}
                        </p>
                      )}
                      <p className="journey-details__leg-line">Not included until you answer</p>
                      <p className="journey-details__leg-source">From your plan</p>
                    </div>
                  </li>
                )
              })}
            </ol>
          </section>

          <p className="journey-details__note">
            Planned, not recorded. Moves asks how it went on {shortDate(journey.date)}; nothing is
            counted until you answer.
          </p>

          <div className="journey-details__actions">
            <Button variant="secondary" href={`/journeys/${journey._id}/edit`}>
              Edit plan
            </Button>
            <button
              type="button"
              className="journey-details__delete"
              aria-label="Remove plan"
              onClick={() => setConfirmingDelete(true)}
            >
              <img src={trashIcon} alt="" width={24} height={24} />
            </button>
          </div>
        </div>

        {toast && <Toast message={toast} />}

        {confirmingDelete && (
          <ConfirmDialog
            title="Remove this plan?"
            body="It disappears from your plans. You can undo this right after."
            cancelLabel="Keep it"
            confirmLabel="Remove"
            onCancel={() => setConfirmingDelete(false)}
            onConfirm={handleDelete}
          />
        )}
      </main>
    )
  }

  const grams = journeyGrams(journey.legs)
  const distance = journeyDistance(journey)
  const durations = journey.legs.map((leg) => leg.durationMin)
  const allDurations = durations.every((value) => value !== null)
  const totalMinutes = durations.reduce<number>((sum, value) => sum + (value ?? 0), 0)
  const hasTram = journey.legs.some((leg) => PROVISIONAL_MODES.includes(leg.mode))
  const hasWalk = journey.legs.some((leg) => leg.mode === 'walk')
  const saved = grams !== null && distance !== null && distance > 0 ? carGrams(distance) - grams : 0
  const endTime =
    journey.startTime && allDurations && totalMinutes > 0
      ? addMinutes(journey.startTime, totalMinutes)
      : null

  const legStarts = legStartTimes(journey.startTime, journey.legs)

  let sourceText = `Estimated · ${EMISSION_SOURCE} · How we calculate emissions`
  if (grams === null) sourceText = 'No distance, so no estimate · How we calculate emissions'
  else if (hasTram) sourceText = 'Estimated · tram factor is provisional · How we calculate emissions'

  return (
    <main className="journey-details">
      {bar}

      <div className="journey-details__content">
        {deleteFailed && (
          <Banner title="Couldn’t delete this journey" body="Check your connection and try again." />
        )}

        <div className="journey-details__intro">
          {journey.source === 'changed' && <span className="journey-details__badge">Changed</span>}
          <p className="journey-details__meta">
            {shortDate(journey.date)} · {sourceSuffix(journey)}
          </p>
          <h2 className="journey-details__title">
            {journey.fromName} → {journey.toName}
          </h2>
        </div>

        <dl className="journey-details__stats">
          <div>
            <dt className="sr-only">Distance</dt>
            <dd>
              <strong>{distance === null ? '—' : formatNumber(distance)}</strong> km
            </dd>
          </div>
          <div>
            <dt className="sr-only">Time</dt>
            <dd>
              <strong>{totalMinutes > 0 ? totalMinutes : '—'}</strong> min
            </dd>
          </div>
          <div>
            <dt className="sr-only">Emissions</dt>
            <dd>
              {grams === null ? (
                <>
                  <strong className="journey-details__missing">not included</strong> CO₂e
                </>
              ) : (
                <>
                  <strong>{formatKg(grams).replace(' kg', '')}</strong> kg CO₂e
                </>
              )}
            </dd>
          </div>
        </dl>

        {grams === null && (
          <p className="journey-details__note">
            This journey has no distance, so its CO₂e can’t be estimated. That is missing data, not
            0 kg.
          </p>
        )}

        {grams !== null && hasTram && (
          <p className="journey-details__note">
            Includes a provisional tram factor of {GRAMS_PER_KM.tram} g per km: a project estimate,
            not an official Austrian value.{hasWalk ? ' The walk is a real 0 kg.' : ''}
          </p>
        )}

        {saved > 0 && distance !== null && (
          <section className="journey-details__compare" aria-label="Comparison with driving">
            <TravellerBadge mode={dominantMode(journey.legs)} />
            <div>
              <p className="journey-details__compare-title">
                {formatKg(saved)} less CO₂e than driving
              </p>
              <p className="journey-details__compare-sub">{comparisonSubtitle(journey.legs)}</p>
              <p className="journey-details__compare-body">
                Compared with driving the same {formatNumber(distance)} km in a combustion engine car.
              </p>
            </div>
            <button
              type="button"
              className="journey-details__compare-info"
              aria-label="How we calculate emissions"
              onClick={() => setShowCalculation(true)}
            >
              <span
                className="journey-details__icon"
                aria-hidden="true"
                style={{ maskImage: `url("${infoIcon}")`, WebkitMaskImage: `url("${infoIcon}")` }}
              />
            </button>
          </section>
        )}

        {journey.source === 'changed' && (
          <p className="journey-details__note">Changed for {dayWord(journey)}. Your usual journey stays the same.</p>
        )}
        {journey.source === 'usual' && (
          <p className="journey-details__note">Your usual journey, recorded as usual.</p>
        )}

        <section className="journey-details__timeline" aria-label="How you travelled">
          {journey.startTime && (
            <div className="journey-details__span">
              <span className="journey-details__time">{journey.startTime}</span>
              <span className="journey-details__span-text">
                {totalMinutes > 0 ? `${totalMinutes} min door to door` : ''}
              </span>
              <span className="journey-details__time journey-details__time--end">{endTime ?? ''}</span>
            </div>
          )}

          {totalMinutes > 0 && (
            <>
              <div className="journey-details__timebar" aria-hidden="true">
                {journey.legs.map((leg) => {
                  const unknown =
                    leg.durationMin === null || (legGrams(leg) === null && !ZERO_MODES.includes(leg.mode))
                  return (
                    <span
                      key={leg._id}
                      className={
                        unknown
                          ? 'journey-details__segment journey-details__segment--unknown'
                          : 'journey-details__segment'
                      }
                      style={{
                        flexGrow: leg.durationMin ?? 1,
                        background: unknown ? undefined : MODE_COLORS[leg.mode],
                      }}
                    />
                  )
                })}
              </div>
              <p className="journey-details__bar-note">Bar shows time, not CO₂e.</p>
            </>
          )}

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
              const source = legSourceLine(leg, journey)
              return (
                <li key={leg._id} className="journey-details__leg">
                  <span className="journey-details__time">{legStarts[index] ?? ''}</span>
                  <span
                    className={
                      leg.distanceKm === null && !ZERO_MODES.includes(leg.mode)
                        ? 'journey-details__line journey-details__line--unknown'
                        : 'journey-details__line'
                    }
                    style={{ background: MODE_COLORS[leg.mode] }}
                  />
                  <img src={info.icon} alt="" width={22} height={22} />
                  <div className="journey-details__leg-text">
                    <p className="journey-details__leg-title">{headline}</p>
                    {journey.legs.length > 1 && (
                      <p className="journey-details__leg-line">
                        {leg.fromName} → {leg.toName}
                      </p>
                    )}
                    <p
                      className={
                        legGrams(leg) === null
                          ? 'journey-details__leg-line journey-details__leg-line--muted'
                          : 'journey-details__leg-line'
                      }
                    >
                      {legCo2Line(leg)}
                    </p>
                    {source && <p className="journey-details__leg-source">{source}</p>}
                    {legGrams(leg) === null && (
                      <div className="journey-details__add-distance">
                        <Button size="small" onClick={() => setDistanceLeg(leg._id)}>
                          Add distance
                        </Button>
                      </div>
                    )}
                  </div>
                </li>
              )
            })}
          </ol>

          <div className="journey-details__arrive">
            <span className="journey-details__time">{endTime ?? ''}</span>
            <span>Arrive {journey.toName}</span>
          </div>
        </section>

        {journey.purposes?.length ? (
          <div className="journey-details__why">
            <p className="journey-details__why-label">Purpose</p>
            <p className="journey-details__why-text">{journey.purposes.join(', ')}</p>
          </div>
        ) : null}

        
        {journey.reasons.length > 0 && (
          <div className="journey-details__why">
            <p className="journey-details__why-label">Why</p>
            <p className="journey-details__why-text">{journey.reasons.join(', ')}</p>
            {journey.reasonNote && <p className="journey-details__why-note">{journey.reasonNote}</p>}
          </div>
        )}

        <button type="button" className="journey-details__source" onClick={() => setShowCalculation(true)}>
          <span
            className="journey-details__icon journey-details__icon--small"
            aria-hidden="true"
            style={{ maskImage: `url("${infoIcon}")`, WebkitMaskImage: `url("${infoIcon}")` }}
          />
          <span>{sourceText}</span>
        </button>

        <div className="journey-details__actions">
          <Button variant="secondary" href={`/journeys/${journey._id}/edit`}>
            Edit journey
          </Button>
          <button
            type="button"
            className="journey-details__delete"
            aria-label="Delete journey"
            onClick={() => setConfirmingDelete(true)}
          >
            <img src={trashIcon} alt="" width={24} height={24} />
          </button>
        </div>

        <p className="journey-details__footnote">
          Delete removes only this journey, with Undo. Changed values apply to this day; your usual
          journey stays the same.
        </p>
      </div>

      {toast && <Toast message={toast} />}

      {confirmingDelete && (
        <ConfirmDialog
          title="Delete this journey?"
          body="It disappears from your day. You can undo this right after."
          cancelLabel="Keep it"
          confirmLabel="Delete"
          onCancel={() => setConfirmingDelete(false)}
          onConfirm={handleDelete}
        />
      )}
      {showCalculation && (
        <CalculationSheet legs={journey.legs} onClose={() => setShowCalculation(false)} />
      )}
      {distanceLeg && (() => {
        const leg = journey.legs.find((item) => item._id === distanceLeg)
        if (!leg) return null
        return (
          <DistanceSheet
            modeLabel={modeInfo(leg.mode).label}
            context={`${journey.fromName} → ${journey.toName} · ${shortDate(journey.date)}${journey.startTime ? `, ${journey.startTime}` : ''}`}
            saving={distanceSaving}
            failed={distanceFailed}
            onSave={handleDistance}
            onClose={() => {
              setDistanceLeg(null)
              setDistanceFailed(false)
            }}
          />
        )
      })()}
    </main>
  )
}
