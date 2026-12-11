import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { getCurrentUser } from '../api/auth'
import { listPlaces, type Place } from '../api/places'
import type { Point } from '../api/routing'
import { saveUsualJourney } from '../api/usualJourneys'
import plusIcon from '../assets/icon-plus.svg'
import BackButton from '../components/BackButton'
import Banner from '../components/Banner'
import Button from '../components/Button'
import Chip from '../components/Chip'
import LegCard from '../components/LegCard'
import LegSheet, { type LegValues } from '../components/LegSheet'
import PlaceField from '../components/PlaceField'
import PlacePicker, { type PickedPlace } from '../components/PlacePicker'
import TimeField from '../components/TimeField'
import { DAYS, MODES, modeInfo, type Day, type Mode } from '../data/modes'
import './SetupPage.css'
import { formatKg, legGrams } from '../data/emissions'

type FieldErrors = { from?: string; to?: string; mode?: string }

type Leg = LegValues & { key: number }

type SheetState = { kind: 'closed' } | { kind: 'add' } | { kind: 'edit'; index: number }

let nextKey = 1

function formatKm(km: number) {
  return `${km.toLocaleString('en', { maximumFractionDigits: 1 })} km`
}

export default function SetupPage() {
  const navigate = useNavigate()
  const fromRef = useRef<HTMLButtonElement>(null)
  const toRef = useRef<HTMLButtonElement>(null)

  const [from, setFrom] = useState<PickedPlace | null>(null)
  const [to, setTo] = useState<PickedPlace | null>(null)
  const fromName = from?.name ?? ''
  const toName = to?.name ?? ''
  const [startTime, setStartTime] = useState('')
  const [days, setDays] = useState<Day[]>([])
  const [legs, setLegs] = useState<Leg[]>([])
  const [sheet, setSheet] = useState<SheetState>({ kind: 'closed' })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [unreachable, setUnreachable] = useState(false)
  const [saving, setSaving] = useState(false)
  const [places, setPlaces] = useState<Place[]>([])
  const [picking, setPicking] = useState<'from' | 'to' | null>(null)

  useEffect(() => {
    getCurrentUser().then((user) => {
      if (!user) navigate('/login', { replace: true })
    })
    listPlaces().then((result) => {
      if (result.status === 'ok') setPlaces(result.places)
    })
  }, [navigate])

  const journeyFrom = fromName.trim() || 'From'
  const journeyTo = toName.trim() || 'To'

  function pointOf(picked: PickedPlace | null): Point | null {
    if (!picked) return null
    if ('placeId' in picked.place) {
      const placeId = picked.place.placeId
      const saved = places.find((place) => place._id === placeId)
      return saved && saved.lat != null && saved.lon != null ? { lat: saved.lat, lon: saved.lon } : null
    }
    const { lat, lon } = picked.place
    return lat != null && lon != null ? { lat, lon } : null
  }

  function legFrom(leg: LegValues) {
    return leg.sameAsJourney ? journeyFrom : leg.fromName
  }

  function legTo(leg: LegValues) {
    return leg.sameAsJourney ? journeyTo : leg.toName
  }

  function newLegValues(): LegValues {
    const previous = legs[legs.length - 1]
    const startsAt = previous && !previous.sameAsJourney ? previous.toName : fromName.trim()
    return {
      mode: 'walk',
      sameAsJourney: false,
      fromName: startsAt,
      toName: '',
      distanceKm: null,
      durationMin: null,
      distanceUnknown: false,
    }
  }

  function toggleDay(day: Day) {
    setDays(days.includes(day) ? days.filter((item) => item !== day) : [...days, day])
  }

  function chooseMode(mode: Mode) {
    if (legs.length === 0) {
      setLegs([
        {
          key: nextKey++,
          mode,
          sameAsJourney: true,
          fromName: '',
          toName: '',
          distanceKm: null,
          durationMin: null,
          distanceUnknown: false,
        },
      ])
    } else {
      setLegs([
        {
          ...legs[0],
          mode,
          ...(legs[0].estimated ? { distanceKm: null, durationMin: null, estimated: false } : {}),
        },
      ])
    }
    setErrors({ ...errors, mode: undefined })
    setSheet({ kind: 'edit', index: 0 })
  }

  function handleSheetDone(values: LegValues) {
    if (sheet.kind === 'add') {
      setLegs([...legs, { key: nextKey++, ...values }])
    }
    if (sheet.kind === 'edit') {
      setLegs(legs.map((item, i) => (i === sheet.index ? { ...item, ...values } : item)))
    }
    setSheet({ kind: 'closed' })
  }

  function handleRemove(index: number) {
    setLegs(legs.filter((_, i) => i !== index))
    setSheet({ kind: 'closed' })
  }

  function handlePick(picked: PickedPlace) {
    if (picking === 'from') {
      setFrom(picked)
      setErrors({ ...errors, from: undefined })
    }
    if (picking === 'to') {
      setTo(picked)
      setErrors({ ...errors, to: undefined })
    }
    setPicking(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return

    const newErrors: FieldErrors = {}
    if (!fromName.trim()) newErrors.from = 'Choose where your journey starts.'
    if (!toName.trim()) newErrors.to = 'Choose where your journey ends.'
    if (legs.length === 0) newErrors.mode = 'Choose how you usually travel.'
    setErrors(newErrors)
    setUnreachable(false)

    if (newErrors.from) {
      fromRef.current?.focus()
      return
    }
    if (newErrors.to) {
      toRef.current?.focus()
      return
    }
    if (newErrors.mode || !from || !to) return

    setSaving(true)
    const result = await saveUsualJourney({
      from: from.place,
      to: to.place,
      startTime: startTime || null,
      days: DAYS.map((day) => day.id).filter((day) => days.includes(day)),
      legs: legs.map((leg) => ({
        mode: leg.mode,
        fromName: legFrom(leg),
        toName: legTo(leg),
        distanceKm: leg.distanceKm,
        durationMin: leg.durationMin,
        distanceSource: leg.distanceKm !== null ? (leg.estimated ? 'estimated' : 'entered') : null,
      })),
    })
    setSaving(false)

    if (result === 'ok') {
      navigate('/today', { replace: true })
    } else if (result === 'logged-out') {
      navigate('/login', { replace: true })
    } else {
      setUnreachable(true)
    }
  }

  function cardTitle(leg: Leg) {
    const label = modeInfo(leg.mode).label
    return leg.distanceKm !== null ? `${label} · ${formatKm(leg.distanceKm)}` : label
  }

  function cardDetail(leg: Leg) {
    if (leg.distanceKm === null && leg.durationMin === null) {
      return `${legFrom(leg)} → ${legTo(leg)}`
    }
    const parts = []
    if (leg.durationMin !== null) parts.push(`${leg.durationMin} min`)
    const grams = legGrams(leg)
    if (grams !== null) parts.push(`${formatKg(grams)} CO₂e`)
    parts.push(leg.estimated ? 'estimated' : 'entered by you')
    return parts.join(' · ')
  }

  const editing = sheet.kind === 'edit' ? sheet.index : null

  return (
    <div className="setup">
      <header className="setup__bar">
        <BackButton disabled={saving} />
        <p className="setup__bar-title">Step 2 of 2</p>
        <button
          type="button"
          className="setup__skip"
          disabled={saving}
          onClick={() => navigate('/today', { replace: true })}
        >
          Skip
        </button>
      </header>

      <form className="setup__content" onSubmit={handleSubmit} noValidate>
        <div className="setup__form">
          <div className="setup__intro">
            <h1 className="setup__title">Your usual journey</h1>
            <p className="setup__lead">
              Add the journey you make most days. Places you choose are saved too. You can change all
              of this later.
            </p>
          </div>

          {unreachable && (
            <Banner title="Couldn’t save your journey" body="Check your connection and try again." />
          )}

          <div className="setup__fields">
            <PlaceField
              id="from"
              label="From"
              value={from?.name ?? null}
              error={errors.from}
              buttonRef={fromRef}
              onClick={() => setPicking('from')}
            />
            <PlaceField
              id="to"
              label="To"
              value={to?.name ?? null}
              error={errors.to}
              buttonRef={toRef}
              onClick={() => setPicking('to')}
            />
            <TimeField
              id="start"
              label="Start"
              placeholder="Choose a time"
              value={startTime}
              onChange={setStartTime}
            />
          </div>

          <fieldset className="setup__group">
            <legend className="setup__group-label">Usual days</legend>
            <div className="setup__chips">
              {DAYS.map((day) => (
                <Chip
                  key={day.id}
                  label={day.short}
                  accessibleLabel={day.long}
                  selected={days.includes(day.id)}
                  onClick={() => toggleDay(day.id)}
                />
              ))}
            </div>
          </fieldset>

          <fieldset className="setup__group">
            <legend className="setup__group-label">How you usually travel</legend>
            {legs.length <= 1 && (
              <div className="setup__chips">
                {MODES.map((item) => (
                  <Chip
                    key={item.id}
                    label={item.label}
                    icon={item.icon}
                    selected={legs[0]?.mode === item.id}
                    onClick={() => chooseMode(item.id)}
                  />
                ))}
              </div>
            )}
            {errors.mode && <p className="setup__error">{errors.mode}</p>}
            {legs.map((leg, index) => (
              <LegCard
                key={leg.key}
                mode={leg.mode}
                title={cardTitle(leg)}
                detail={cardDetail(leg)}
                onClick={() => setSheet({ kind: 'edit', index })}
              />
            ))}
            {legs.length > 0 && (
              <div>
                <Button
                  variant="secondary"
                  size="small"
                  icon={plusIcon}
                  onClick={() => setSheet({ kind: 'add' })}
                >
                  Add transport
                </Button>
              </div>
            )}
          </fieldset>
        </div>

        <div className="setup__actions">
          <Button type="submit">{saving ? 'Saving…' : 'Save and finish'}</Button>
        </div>
      </form>

      {sheet.kind !== 'closed' && (
        <LegSheet
          open
          title={sheet.kind === 'add' ? 'Add transport' : 'Edit transport'}
          initial={editing !== null ? legs[editing] : newLegValues()}
          journeyFrom={journeyFrom}
          journeyTo={journeyTo}
          suggestedFrom={fromName.trim()}
          fromPoint={pointOf(from)}
          wording="transport"
          toPoint={pointOf(to)}
          onDone={handleSheetDone}
          onRemove={editing !== null && legs.length > 1 ? () => handleRemove(editing) : undefined}
          onClose={() => setSheet({ kind: 'closed' })}
        />
      )}
      {picking && (
        <PlacePicker
          title={picking === 'from' ? 'From' : 'To'}
          places={places}
          nameOnly
          addsToMyPlaces
          onPick={handlePick}
          onClose={() => setPicking(null)}
        />
      )}
    </div>
  )
}