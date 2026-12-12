import { useState } from 'react'
import type { Place } from '../api/places'
import { canEstimate, estimateRoute, type Point } from '../api/routing'
import searchIcon from '../assets/icon-search.svg'
import { formatKg, legFactor, legGrams, legPeople, PROVISIONAL_MODES, type CarType } from '../data/emissions'
import { MODES, modeInfo, type Mode } from '../data/modes'
import BottomSheet from './BottomSheet'
import Button from './Button'
import Chip from './Chip'
import PlaceField from './PlaceField'
import PlacePicker from './PlacePicker'
import TextField from './TextField'
import './LegSheet.css'

export type LegValues = {
  mode: Mode
  sameAsJourney: boolean
  fromName: string
  toName: string
  distanceKm: number | null
  durationMin: number | null
  estimated?: boolean
  distanceUnknown?: boolean
  carType?: CarType | null
  people?: number | null
}

export type LegDraft = Omit<LegValues, 'mode'> & { mode: Mode | null }

type LegSheetProps = {
  open: boolean
  title: string
  initial: LegDraft
  journeyFrom: string
  journeyTo: string
  suggestedFrom: string
  onDone: (values: LegValues) => void
  onRemove?: () => void
  onMoveUp?: () => void
  places?: Place[]
  fromPoint?: Point | null
  toPoint?: Point | null
  pickerTitle?: string
  onClose: () => void
  wording?: 'part' | 'transport'
  allowSame?: boolean
  intro?: string
}

function readNumber(text: string): number | null | 'invalid' {
  const clean = text.trim().replace(',', '.')
  if (!clean) return null
  const number = Number(clean)
  if (!Number.isFinite(number) || number <= 0) return 'invalid'
  return number
}

function co2Line(
  mode: Mode,
  distanceKm: number | null | 'invalid',
  carType: CarType,
  people: number,
) {
  if (mode === 'walk') return 'This transport: 0 kg CO₂e. Walking counts as 0.'
  if (mode === 'bike') return 'This transport: 0 kg CO₂e. Cycling counts as 0.'
  if (distanceKm === null || distanceKm === 'invalid') {
    return 'This transport’s CO₂e appears once it has a distance.'
  }
  const label =
    mode === 'car'
      ? carType === 'electric'
        ? 'electric car'
        : 'combustion engine car'
      : modeInfo(mode).label.toLowerCase()
  const leg = { mode, distanceKm, carType, people }
  const grams = legGrams(leg)
  const km = distanceKm.toLocaleString('en-GB', { maximumFractionDigits: 1 })
  const factor = legFactor(leg).toLocaleString('en-GB', { maximumFractionDigits: 1 })
  const share = legPeople(leg) > 1 ? ` ÷ ${legPeople(leg)} people` : ''
  const provisional = PROVISIONAL_MODES.includes(mode) ? ', provisional' : ''
  return `This transport: ${formatKg(grams ?? 0)} CO₂e · ${km} km × ${factor} g${share} (${label}${provisional}).`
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
  onMoveUp,
  places,
  fromPoint,
  toPoint,
  pickerTitle = 'Transport',
  onClose,
  wording = 'part',
  allowSame = true,
  intro,
}: LegSheetProps) {
  const [mode, setMode] = useState<Mode | null>(initial.mode)
  const [sameAsJourney, setSameAsJourney] = useState(allowSame && initial.sameAsJourney)
  const [fromName, setFromName] = useState(initial.fromName)
  const [toName, setToName] = useState(initial.toName)
  const [distance, setDistance] = useState(initial.distanceKm?.toString() ?? '')
  const [duration, setDuration] = useState(initial.durationMin?.toString() ?? '')
  const [picking, setPicking] = useState<'from' | 'to' | null>(null)
  const [errors, setErrors] = useState<{ distance?: string; duration?: string }>({})
  const [estimating, setEstimating] = useState(false)
  const [estimated, setEstimated] = useState(initial.estimated ?? false)
  const [estimateNote, setEstimateNote] = useState<string | null>(null)
  const [carType, setCarType] = useState<CarType>(initial.carType ?? 'combustion')
  const [people, setPeople] = useState(initial.people ?? 1)
  const askUnknown = wording === 'transport'
  const [unknown, setUnknown] = useState(
    initial.distanceUnknown ?? (askUnknown && initial.mode !== null && initial.distanceKm === null),
  )

  const ready = mode !== null && (sameAsJourney || (fromName.trim() !== '' && toName.trim() !== ''))

    async function handleEstimate() {
    if (!mode || !fromPoint || !toPoint || estimating) return
    setEstimating(true)
    setEstimateNote(null)
    const result = await estimateRoute(mode, fromPoint, toPoint)
    setEstimating(false)
    if (result.status === 'ok') {
      setDistance(result.estimate.distanceKm.toString())
      setDuration(result.estimate.durationMin.toString())
      setEstimated(true)
      setErrors({})
    } else {
      setEstimateNote('Couldn’t estimate the route. Enter the distance yourself.')
    }
  }

  function handleDone() {
    if (!mode) return
    const distanceKm = readNumber(distance)
    const durationMin = readNumber(duration)
    let distanceError: string | undefined
    if (!unknown && (distanceKm === 'invalid' || (distanceKm ?? 0) > 2000)) {
      distanceError = 'Enter a distance in km, like 31.'
    } else if (askUnknown && !unknown && distanceKm === null) {
      distanceError = 'Enter the kilometres, or tick Distance unknown.'
    }
    const newErrors = {
      distance: distanceError,
      duration: durationMin === 'invalid' || (durationMin ?? 0) > 1440 ? 'Enter minutes, like 52.' : undefined,
    }
    setErrors(newErrors)
    if (newErrors.distance || newErrors.duration) return

    onDone({
      mode,
      sameAsJourney,
      fromName: sameAsJourney ? '' : fromName.trim(),
      toName: sameAsJourney ? '' : toName.trim(),
      distanceKm: unknown || distanceKm === 'invalid' ? null : distanceKm,
      durationMin: durationMin === 'invalid' || durationMin === null ? null : Math.round(durationMin),
      estimated, distanceUnknown: unknown,
      carType: mode === 'car' ? carType : null,
      people: mode === 'car' ? people : null,
    })
  }

  return (
    <BottomSheet title={title} open={open} onClose={onClose}>
      {intro && <p className="leg-sheet__help">{intro}</p>}

      {allowSame && (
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
              ? `Uses the journey’s From → To. Turn it off to set this ${wording}’s own From and To.`
              : `Off: this ${wording} needs its own From and To. Each next ${wording} starts where the previous one ended.`}
          </p>
        </div>
      )}

      <fieldset className="leg-sheet__group">
        <legend className="leg-sheet__label">Mode</legend>
        <div className="leg-sheet__chips">
          {MODES.map((item) => (
            <Chip
              key={item.id}
              label={item.label}
              icon={item.icon}
              selected={mode === item.id}
              onClick={() => {
                setMode(item.id)
                if (estimated) {
                  setEstimated(false)
                  setDistance('')
                  setDuration('')
                }
              }}
            />
          ))}
        </div>
      </fieldset>

      

      {mode === 'car' && (
        <fieldset className="leg-sheet__group">
          <legend className="leg-sheet__label">Car type</legend>
          <div className="leg-sheet__chips">
            <Chip
              label="Combustion engine car"
              selected={carType === 'combustion'}
              onClick={() => setCarType('combustion')}
            />
            <Chip
              label="Electric car"
              selected={carType === 'electric'}
              onClick={() => setCarType('electric')}
            />
          </div>
          <p className="leg-sheet__help">
            Electric: charging electricity and making the car count, so not zero. Hybrid? Choose
            Combustion engine car.
          </p>
        </fieldset>
      )}

      {mode === 'car' && (
        <div className="leg-sheet__people">
          <div className="leg-sheet__people-text">
            <span className="leg-sheet__people-title">People in the car</span>
            <span className="leg-sheet__help">Including you. The car’s CO₂e is shared.</span>
          </div>
          <div className="leg-sheet__stepper">
            <button
              type="button"
              aria-label="Fewer people"
              disabled={people <= 1}
              onClick={() => setPeople(people - 1)}
            >
              −
            </button>
            <span aria-live="polite">{people}</span>
            <button
              type="button"
              aria-label="More people"
              disabled={people >= 9}
              onClick={() => setPeople(people + 1)}
            >
              +
            </button>
          </div>
        </div>
      )}

      {sameAsJourney ? (
        <div className="leg-sheet__route">
          <span className="leg-sheet__route-label">From → To</span>
          <span className="leg-sheet__route-value">
            {journeyFrom} → {journeyTo}
          </span>
        </div>
      ) : places ? (
        <>
          <PlaceField
            id="leg-from"
            label="From"
            value={fromName.trim() || null}
            onClick={() => setPicking('from')}
          />
          <PlaceField
            id="leg-to"
            label="To"
            value={toName.trim() || null}
            onClick={() => setPicking('to')}
          />
        </>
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
            label={wording === 'part' ? 'To · required' : 'To'}
            placeholder="Choose a place"
            leadingIcon={searchIcon}
            helper={wording === 'part' ? 'Where does this part end?' : undefined}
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
          value={unknown ? '' : distance}
          readOnly={unknown}
          dimmed={unknown}
          onChange={(value) => {
            setDistance(value)
            setEstimated(false)
            if (errors.distance) setErrors({ ...errors, distance: undefined })
          }}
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
      {sameAsJourney && mode !== null && !unknown && fromPoint !== undefined && toPoint !== undefined && (
        <div className="leg-sheet__estimate">
          {canEstimate(mode) && fromPoint && toPoint ? (
            <>
              <Button variant="secondary" size="small" disabled={estimating} onClick={handleEstimate}>
                {estimating ? 'Estimating…' : 'Estimate distance'}
              </Button>
              <p className="leg-sheet__hint">
                {estimated
                  ? 'Estimated route from OSRM on OpenStreetMap data, between the approximate saved points (about 100 m). Change the numbers if you know better.'
                  : 'Tap to look up the route. This sends the two approximate points to an online routing service (OSRM, OpenStreetMap data).'}
              </p>
              {estimateNote && <p className="leg-sheet__hint">{estimateNote}</p>}
            </>
          ) : (
            <p className="leg-sheet__hint">
              {canEstimate(mode)
                ? 'Enter the distance yourself: no point is saved for one of these places.'
                : 'No free routing service for this transport. Enter the distance yourself.'}
            </p>
          )}
        </div>
      )}
      {!sameAsJourney && mode !== null && !unknown && fromPoint !== undefined && (
        <div className="leg-sheet__estimate">
          <p className="leg-sheet__hint">
            This transport has its own From and To, so Moves can’t estimate the distance. Enter it
            yourself, or tick Distance unknown if you don’t know it.
          </p>
        </div>
      )}
      {askUnknown ? (
        <>
          <label className="leg-sheet__check">
            <input
              type="checkbox"
              className="leg-sheet__checkbox"
              checked={unknown}
              onChange={(event) => {
                setUnknown(event.target.checked)
                setErrors({ ...errors, distance: undefined })
              }}
            />
            Distance unknown
          </label>
          {unknown && (
            <p className="leg-sheet__hint">
              Without a distance this transport can’t be included. It will show as “not included”,
              never 0.
            </p>
          )}
        </>
      ) : null}

      

      {wording === 'transport' && mode !== null && (
        <p className="leg-sheet__co2">{co2Line(mode, unknown ? null : readNumber(distance), carType, people)}</p>
      )}

      <div className="leg-sheet__actions">
        <Button disabled={!ready} onClick={handleDone}>
          Done
        </Button>
        {(onRemove || onMoveUp) && (
          <div className="leg-sheet__more">
            {onRemove && (
              <button type="button" className="leg-sheet__remove" onClick={onRemove}>
                {wording === 'transport' ? 'Remove' : 'Remove this part'}
              </button>
            )}
            {onMoveUp && (
              <button type="button" className="leg-sheet__move" onClick={onMoveUp}>
                Move up
              </button>
            )}
          </div>
        )}
      </div>

      {picking && places && (
        <PlacePicker
          title={`${pickerTitle} · ${picking === 'from' ? 'From' : 'To'}`}
          places={places}
          nameOnly
          suggestions={[
            { label: 'Journey start', name: journeyFrom },
            { label: 'Journey end', name: journeyTo },
          ].filter((item) => item.name !== '')}
          onPick={(picked) => {
            if (picking === 'from') setFromName(picked.name)
            else setToName(picked.name)
            setPicking(null)
          }}
          onClose={() => setPicking(null)}
        />
      )}
    </BottomSheet>
  )
}
