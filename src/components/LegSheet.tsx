import { useState } from 'react'
import searchIcon from '../assets/icon-search.svg'
import { MODES, type Mode } from '../data/modes'
import BottomSheet from './BottomSheet'
import Button from './Button'
import Chip from './Chip'
import TextField from './TextField'
import './LegSheet.css'

export type LegValues = {
  mode: Mode
  sameAsJourney: boolean
  fromName: string
  toName: string
  distanceKm: number | null
  durationMin: number | null
}

type LegSheetProps = {
  open: boolean
  title: string
  initial: LegValues
  journeyFrom: string
  journeyTo: string
  suggestedFrom: string
  onDone: (values: LegValues) => void
  onRemove?: () => void
  onClose: () => void
}

function readNumber(text: string): number | null | 'invalid' {
  const clean = text.trim().replace(',', '.')
  if (!clean) return null
  const number = Number(clean)
  if (!Number.isFinite(number) || number <= 0) return 'invalid'
  return number
}

export default function LegSheet({
  open,
  title,
  initial,
  journeyFrom,
  journeyTo,
  suggestedFrom,
  onDone,
  onRemove,
  onClose,
}: LegSheetProps) {
  const [mode, setMode] = useState<Mode | null>(initial.mode)
  const [sameAsJourney, setSameAsJourney] = useState(initial.sameAsJourney)
  const [fromName, setFromName] = useState(initial.fromName)
  const [toName, setToName] = useState(initial.toName)
  const [distance, setDistance] = useState(initial.distanceKm?.toString() ?? '')
  const [duration, setDuration] = useState(initial.durationMin?.toString() ?? '')
  const [errors, setErrors] = useState<{ distance?: string; duration?: string }>({})

  const ready = mode !== null && (sameAsJourney || (fromName.trim() !== '' && toName.trim() !== ''))

  function handleDone() {
    if (!mode) return
    const distanceKm = readNumber(distance)
    const durationMin = readNumber(duration)
    const newErrors = {
      distance: distanceKm === 'invalid' || (distanceKm ?? 0) > 2000 ? 'Enter a distance in km, like 31.' : undefined,
      duration: durationMin === 'invalid' || (durationMin ?? 0) > 1440 ? 'Enter minutes, like 52.' : undefined,
    }
    setErrors(newErrors)
    if (newErrors.distance || newErrors.duration) return

    onDone({
      mode,
      sameAsJourney,
      fromName: sameAsJourney ? '' : fromName.trim(),
      toName: sameAsJourney ? '' : toName.trim(),
      distanceKm: distanceKm === 'invalid' ? null : distanceKm,
      durationMin: durationMin === 'invalid' || durationMin === null ? null : Math.round(durationMin),
    })
  }

  return (
    <BottomSheet title={title} open={open} onClose={onClose}>
      <div className="leg-sheet__same">
        <label className="leg-sheet__check">
          <input
            type="checkbox"
            className="leg-sheet__checkbox"
            checked={sameAsJourney}
            onChange={(event) => {
              setSameAsJourney(event.target.checked)
              if (!event.target.checked && !fromName.trim()) setFromName(suggestedFrom)
            }}
            aria-describedby="leg-sheet-same-help"
          />
          Same as the whole journey
        </label>
        <p className="leg-sheet__help" id="leg-sheet-same-help">
          {sameAsJourney
            ? 'Uses the journey’s From → To. Turn it off to set this part’s own From and To.'
            : 'Off: this part needs its own From and To. Each next part starts where the previous one ended.'}
        </p>
      </div>

      <fieldset className="leg-sheet__group">
        <legend className="leg-sheet__label">Mode</legend>
        <div className="leg-sheet__chips">
          {MODES.map((item) => (
            <Chip
              key={item.id}
              label={item.label}
              icon={item.icon}
              selected={mode === item.id}
              onClick={() => setMode(item.id)}
            />
          ))}
        </div>
      </fieldset>

      {sameAsJourney ? (
        <div className="leg-sheet__route">
          <span className="leg-sheet__route-label">From → To</span>
          <span className="leg-sheet__route-value">
            {journeyFrom} → {journeyTo}
          </span>
        </div>
      ) : (
        <>
          <TextField
            id="leg-from"
            label="From"
            placeholder="Choose a place"
            leadingIcon={searchIcon}
            value={fromName}
            onChange={setFromName}
          />
          <TextField
            id="leg-to"
            label="To · required"
            placeholder="Choose a place"
            leadingIcon={searchIcon}
            helper="Where does this part end?"
            value={toName}
            onChange={setToName}
          />
        </>
      )}

      <div className="leg-sheet__numbers">
        <TextField
          id="leg-distance"
          label="Distance"
          inputMode="decimal"
          suffix="km"
          error={errors.distance}
          value={distance}
          onChange={setDistance}
        />
        <TextField
          id="leg-duration"
          label="Time"
          inputMode="numeric"
          suffix="min"
          error={errors.duration}
          value={duration}
          onChange={setDuration}
        />
      </div>
      <p className="leg-sheet__hint">Optional. Add them if you know them.</p>

      <div className="leg-sheet__actions">
        <Button disabled={!ready} onClick={handleDone}>
          Done
        </Button>
        {onRemove && (
          <button type="button" className="leg-sheet__remove" onClick={onRemove}>
            Remove this part
          </button>
        )}
      </div>
    </BottomSheet>
  )
}