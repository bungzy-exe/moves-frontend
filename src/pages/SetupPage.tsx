import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { getCurrentUser } from '../api/auth'
import { saveUsualJourney } from '../api/usualJourneys'
import searchIcon from '../assets/icon-search.svg'
import BackButton from '../components/BackButton'
import Banner from '../components/Banner'
import Button from '../components/Button'
import Chip from '../components/Chip'
import LegCard from '../components/LegCard'
import TextField from '../components/TextField'
import TimeField from '../components/TimeField'
import { DAYS, MODES, modeInfo, type Day, type Mode } from '../data/modes'
import './SetupPage.css'

type FieldErrors = { from?: string; to?: string; mode?: string }

export default function SetupPage() {
  const navigate = useNavigate()
  const fromRef = useRef<HTMLInputElement>(null)
  const toRef = useRef<HTMLInputElement>(null)

  const [fromName, setFromName] = useState('')
  const [toName, setToName] = useState('')
  const [startTime, setStartTime] = useState('')
  const [days, setDays] = useState<Day[]>([])
  const [mode, setMode] = useState<Mode | null>(null)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [unreachable, setUnreachable] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    getCurrentUser().then((user) => {
      if (!user) navigate('/login', { replace: true })
    })
  }, [navigate])

  function toggleDay(day: Day) {
    setDays(days.includes(day) ? days.filter((item) => item !== day) : [...days, day])
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return

    const newErrors: FieldErrors = {}
    if (!fromName.trim()) newErrors.from = 'Choose where your journey starts.'
    if (!toName.trim()) newErrors.to = 'Choose where your journey ends.'
    if (!mode) newErrors.mode = 'Choose how you usually travel.'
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
    if (!mode) return

    setSaving(true)
    const result = await saveUsualJourney({
      from: { name: fromName.trim() },
      to: { name: toName.trim() },
      startTime: startTime || null,
      days: DAYS.map((day) => day.id).filter((day) => days.includes(day)),
      legs: [
        {
          mode,
          fromName: fromName.trim(),
          toName: toName.trim(),
          distanceKm: null,
          durationMin: null,
          distanceSource: null,
        },
      ],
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

  const legRoute =
    fromName.trim() && toName.trim() ? `${fromName.trim()} → ${toName.trim()}` : 'The whole journey'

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
            <div className="setup__chips">
              {MODES.map((item) => (
                <Chip
                  key={item.id}
                  label={item.label}
                  icon={item.icon}
                  selected={mode === item.id}
                  onClick={() => {
                    setMode(item.id)
                    setErrors({ ...errors, mode: undefined })
                  }}
                />
              ))}
            </div>
            {errors.mode && <p className="setup__error">{errors.mode}</p>}
            {mode && <LegCard mode={mode} title={modeInfo(mode).label} detail={legRoute} />}
          </fieldset>
        </div>

        <div className="setup__actions">
          <Button type="submit">{saving ? 'Saving…' : 'Save and finish'}</Button>
        </div>
      </form>
    </div>
  )
}