import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { getCurrentUser } from '../api/auth'
import { saveUsualJourney } from '../api/usualJourneys'
import plusIcon from '../assets/icon-plus.svg'
import searchIcon from '../assets/icon-search.svg'
import BackButton from '../components/BackButton'
import Banner from '../components/Banner'
import Button from '../components/Button'
import Chip from '../components/Chip'
import LegCard from '../components/LegCard'
import LegSheet, { type LegValues } from '../components/LegSheet'
import TextField from '../components/TextField'
import TimeField from '../components/TimeField'
import { DAYS, MODES, modeInfo, type Day, type Mode } from '../data/modes'
import './SetupPage.css'

type FieldErrors = { from?: string; to?: string; mode?: string }

type Leg = LegValues & { key: number }

type SheetState = { kind: 'closed' } | { kind: 'add' } | { kind: 'edit'; index: number }

let nextKey = 1

function formatKm(km: number) {
  return `${km.toLocaleString('en', { maximumFractionDigits: 1 })} km`
}

export default function SetupPage() {
  const navigate = useNavigate()
  const fromRef = useRef<HTMLInputElement>(null)
  const toRef = useRef<HTMLInputElement>(null)

  const [fromName, setFromName] = useState('')
  const [toName, setToName] = useState('')
  const [startTime, setStartTime] = useState('')
  const [days, setDays] = useState<Day[]>([])
  const [legs, setLegs] = useState<Leg[]>([])
  const [sheet, setSheet] = useState<SheetState>({ kind: 'closed' })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [unreachable, setUnreachable] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    getCurrentUser().then((user) => {
      if (!user) navigate('/login', { replace: true })
    })
  }, [navigate])

  const journeyFrom = fromName.trim() || 'From'
  const journeyTo = toName.trim() || 'To'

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
        },
      ])
    } else {
      setLegs([{ ...legs[0], mode }])
    }
    setErrors({ ...errors, mode: undefined })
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
    if (newErrors.mode) return

    setSaving(true)
    const result = await saveUsualJourney({
      from: { name: fromName.trim() },
      to: { name: toName.trim() },
      startTime: startTime || null,
      days: DAYS.map((day) => day.id).filter((day) => days.includes(day)),
      legs: legs.map((leg) => ({
        mode: leg.mode,
        fromName: legFrom(leg),
        toName: legTo(leg),
        distanceKm: leg.distanceKm,
        durationMin: leg.durationMin,
        distanceSource: leg.distanceKm !== null ? 'entered' : null,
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
    parts.push('entered by you')
    return parts.join(' · ')
  }

  const editing = sheet.kind === 'edit' ? sheet.index : null

  return (
    <div className="setup">
      <header className="setup__bar">
        <BackButton disabled={saving} />
        <p className="setup__bar-title">Set up Moves</p>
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
            <TextField
              id="from"
              label="From"
              placeholder="Choose a place"
              leadingIcon={searchIcon}
              error={errors.from}
              readOnly={saving}
              inputRef={fromRef}
              value={fromName}
              onChange={(value) => {
                setFromName(value)
                setErrors({ ...errors, from: undefined })
              }}
            />
            <TextField
              id="to"
              label="To"
              placeholder="Choose a place"
              leadingIcon={searchIcon}
              error={errors.to}
              readOnly={saving}
              inputRef={toRef}
              value={toName}
              onChange={(value) => {
                setToName(value)
                setErrors({ ...errors, to: undefined })
              }}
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
                  Add another journey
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
          title={sheet.kind === 'add' ? 'Add a journey' : 'Edit journey'}
          initial={editing !== null ? legs[editing] : newLegValues()}
          journeyFrom={journeyFrom}
          journeyTo={journeyTo}
          suggestedFrom={fromName.trim()}
          onDone={handleSheetDone}
          onRemove={editing !== null && legs.length > 1 ? () => handleRemove(editing) : undefined}
          onClose={() => setSheet({ kind: 'closed' })}
        />
      )}
    </div>
  )
}