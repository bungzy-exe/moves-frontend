import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import closeIcon from '../assets/icon-close.svg'
import infoIcon from '../assets/icon-info.svg'
import EstimateBox from '../components/EstimateBox'
import plusIcon from '../assets/icon-plus.svg'
import {
  deleteJourney,
  getJourney,
  saveJourney,
  toDateKey,
  updateJourney,
  type JourneyPlace,
  type NewJourney,
} from '../api/journeys'
import { listPlaces, type Place } from '../api/places'
import { listUsualJourneys } from '../api/usualJourneys'
import Banner from '../components/Banner'
import Button from '../components/Button'
import Chip from '../components/Chip'
import ConfirmDialog from '../components/ConfirmDialog'
import DateField from '../components/DateField'
import LegCard from '../components/LegCard'
import LegSheet, { type LegDraft, type LegValues } from '../components/LegSheet'
import PlaceField from '../components/PlaceField'
import Toast from '../components/Toast'
import { clearDraft, readDraft, saveDraft } from '../data/draft'
import PlacePicker, { type PickedPlace } from '../components/PlacePicker'
import TimeField from '../components/TimeField'
import { formatKg, journeyGrams, legGrams, PROVISIONAL_MODES } from '../data/emissions'
import { DAYS, modeInfo, type Day } from '../data/modes'
import { isPastDateKey } from '../data/days'
import type { Point } from '../api/routing'
import { REASONS } from '../data/reasons'
import { PURPOSES } from '../data/purposes'
import ReasonNoteSheet from '../components/ReasonNoteSheet'
import './NewJourneyPage.css'

type JourneyLeg = LegValues & { key: number; fromUsual?: boolean }

type SheetState = { index: number | null }

type EditorDraft = {
  date: string
  startTime: string
  repeat: boolean
  repeatDays: Day[]
  from: PickedPlace | null
  to: PickedPlace | null
  legs: JourneyLeg[]
  purposes: string[]
  reasons: string[]
  reasonNote?: string
}

let nextKey = 1

function currentTimeRounded() {
  const now = new Date()
  const hours = String(now.getHours()).padStart(2, '0')
  const minutes = String(Math.floor(now.getMinutes() / 5) * 5).padStart(2, '0')
  return `${hours}:${minutes}`
}


const WEEKDAYS: Day[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']

function weekdayOf(dateKey: string): Day {
  const [year, month, day] = dateKey.split('-').map(Number)
  return WEEKDAYS[new Date(year, month - 1, day).getDay()]
}

function todayLabel() {
  return new Date().toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
}

function formatNumber(value: number) {
  return value.toLocaleString('en-GB', { maximumFractionDigits: 1 })
}

function placeHelper(picked: PickedPlace | null, savedAnyway = false) {
  if (!picked || 'placeId' in picked.place) return undefined
  return picked.place.save || savedAnyway
    ? 'Added to My places when you save the journey.'
    : 'Used for this journey only. Not in My places.'
}

function isLaterThanNow(date: string, startTime: string) {
  const now = new Date()
  const today = toDateKey(now)
  return date > today || (date === today && startTime > now.toTimeString().slice(0, 5))
}

export default function NewJourneyPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const { id: editId } = useParams()
  const draftPath = `${location.pathname}${location.search}`
  const [restored] = useState(() => {
    const draft = readDraft<EditorDraft>(draftPath)
    if (!draft) return null
    return { ...draft, legs: draft.legs.map((leg) => ({ ...leg, key: nextKey++ })) }
  })
  const [sessionEnded, setSessionEnded] = useState(false)
  const [notice, setNotice] = useState<string | null>(() =>
    restored && (location.state as { loggedInAgain?: boolean } | null)?.loggedInAgain
      ? 'Logged in. Your journey is still here.'
      : null,
  )
  const isEdit = editId !== undefined
  const usualId = isEdit ? null : searchParams.get('usual')
  const isChange = usualId !== null
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [deleteFailed, setDeleteFailed] = useState(false)
  const [edited, setEdited] = useState(restored !== null)
  const [date, setDate] = useState(() => {
    if (restored) return restored.date
    const requested = searchParams.get('date')
    return requested && /^\d{4}-\d{2}-\d{2}$/.test(requested) ? requested : toDateKey(new Date())
  })
  const [startTime, setStartTime] = useState(() => restored?.startTime ?? currentTimeRounded())
  const [repeat, setRepeat] = useState(restored?.repeat ?? false)
  const [repeatDays, setRepeatDays] = useState<Day[]>(() => restored?.repeatDays ?? [weekdayOf(date)])
  const daysRef = useRef<HTMLDivElement>(null)
  const [places, setPlaces] = useState<Place[]>([])
  const [from, setFrom] = useState<PickedPlace | null>(restored?.from ?? null)
  const [to, setTo] = useState<PickedPlace | null>(restored?.to ?? null)
  const [picking, setPicking] = useState<'from' | 'to' | null>(null)
  const [legs, setLegs] = useState<JourneyLeg[]>(restored?.legs ?? [])
  const [purposes, setPurposes] = useState<string[]>(restored?.purposes ?? [])
  const [reasons, setReasons] = useState<string[]>(restored?.reasons ?? [])
  const [reasonNote, setReasonNote] = useState(restored?.reasonNote ?? '')
  const [noteOpen, setNoteOpen] = useState(false)
  const lastLegRef = useRef<HTMLLIElement>(null)
  const [sheet, setSheet] = useState<SheetState | null>(null)
  const [triedSave, setTriedSave] = useState(false)
  const [confirmingDiscard, setConfirmingDiscard] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  const fromRef = useRef<HTMLButtonElement>(null)
  const toRef = useRef<HTMLButtonElement>(null)
  const addRef = useRef<HTMLDivElement>(null)

  const errors = {
    from: triedSave && !from ? 'Choose where you started' : undefined,
    to: triedSave && !to ? 'Choose where you went' : undefined,
    legs: triedSave && legs.length === 0 ? 'Add at least one transport: how did you travel?' : undefined,
    days: triedSave && repeat && repeatDays.length === 0 ? 'Choose at least one day.' : undefined,
  }
  const canRepeat = !isEdit && !isChange
  const isLater = isLaterThanNow(date, startTime ?? '')

  function toggleDay(day: Day) {
    setRepeatDays((current) =>
      current.includes(day) ? current.filter((item) => item !== day) : [...current, day],
    )
    setEdited(true)
  }
  const hasInput = isChange || isEdit ? edited : from !== null || to !== null || legs.length > 0

  const requestedDate = searchParams.get('date')
  const pastDay = !isEdit && isPastDateKey(requestedDate) ? requestedDate : null
  const homePath = pastDay ? `/days/${pastDay}` : '/today'
  const leavePath = editId ? `/journeys/${editId}` : homePath

  function handleClose() {
    if (hasInput) setConfirmingDiscard(true)
    else navigate(leavePath)
  }

  function goToLogin() {
    saveDraft<EditorDraft>(draftPath, { date, startTime, repeat, repeatDays, from, to, legs, purposes, reasons, reasonNote })
    navigate('/login', { state: { returnTo: draftPath } })
  }

  async function handleSave() {
    if (sessionEnded) {
      goToLogin()
      return
    }
    setTriedSave(true)
    setSaveFailed(false)
    if (canRepeat && repeat && repeatDays.length === 0) {
      daysRef.current?.querySelector('button')?.focus()
      return
    }
    if (!from) {
      fromRef.current?.focus()
      return
    }
    if (!to) {
      toRef.current?.focus()
      return
    }
    if (legs.length === 0) {
      addRef.current?.querySelector('button')?.focus()
      return
    }
    if (showGap) {
      lastLegRef.current?.querySelector('button')?.focus()
      return
    }

    setSaving(true)
    const payload: NewJourney = {
      date,
      startTime: startTime || null,
      from: from.place,
      to: to.place,
      legs: legs.map((leg) => ({
        mode: leg.mode,
        fromName: legStart(leg),
        toName: legEnd(leg),
        distanceKm: leg.distanceKm,
        durationMin: leg.durationMin,
        distanceSource: leg.distanceKm === null ? null : leg.estimated ? 'estimated' : 'entered',
        carType: leg.mode === 'car' ? (leg.carType ?? 'combustion') : null,
        people: leg.mode === 'car' ? (leg.people ?? 1) : null,
      })),
      purposes,
      reasons,
      reasonNote,
    }
    const result = editId
      ? await updateJourney(editId, payload)
      : await saveJourney({
          ...payload,
          usualJourneyId: usualId,
          repeatDays: canRepeat && repeat ? repeatDays : undefined,
        })
    setSaving(false)

    if (result.status === 'ok') {
      clearDraft()
      let toast = result.journey.planned ? 'Plan saved' : 'Journey added'
      if (isChange) toast = 'Saved. Your usual journey stays the same.'
      if (editId) {
        navigate(`/journeys/${editId}`, { replace: true, state: { toast: 'Changes saved' } })
        return
      }
      if (canRepeat && repeat) {
        navigate(homePath, {
          replace: true,
          state: { toast: 'Saved. Usual journey added.', link: '/me' },
        })
        return
      }
      navigate(homePath, { replace: true, state: { toast, deleteId: result.journey._id } })
      return
    }
    if (result.status === 'not-found') {
      navigate(homePath, { replace: true })
      return
    }
    if (result.status === 'already-answered') {
      navigate(homePath, {
        replace: true,
        state: {
          toast: pastDay
            ? 'This journey already has an answer for that day.'
            : 'This journey already has an answer for today.',
        },
      })
      return
    }
    if (result.status === 'logged-out') {
      saveDraft<EditorDraft>(draftPath, { date, startTime, repeat, repeatDays, from, to, legs, purposes, reasons, reasonNote })
      setSessionEnded(true)
      window.scrollTo({ top: 0 })
      return
    }
    setSaveFailed(true)
  }

  async function handleDelete() {
    if (!editId) return
    setConfirmingDelete(false)
    setDeleteFailed(false)
    const result = await deleteJourney(editId)
    if (result === 'ok' || result === 'not-found') {
      navigate('/today', { replace: true, state: { toast: 'Journey deleted', restoreId: editId } })
      return
    }
    if (result === 'logged-out') {
      navigate('/login', { replace: true })
      return
    }
    setDeleteFailed(true)
  }

  const fromName = from?.name ?? ''
  const toName = to?.name ?? ''
  const placesChosen = fromName !== '' && toName !== ''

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

  function legStart(leg: LegValues) {
    return leg.sameAsJourney ? fromName : leg.fromName
  }

  function legEnd(leg: LegValues) {
    return leg.sameAsJourney ? toName : leg.toName
  }

  const editing = sheet?.index ?? null
  const lastLeg = legs[legs.length - 1]
  const lastEnd = lastLeg ? legEnd(lastLeg) : ''
  const showGap = lastLeg !== undefined && toName !== '' && lastEnd !== toName
  const allowSame = placesChosen && (legs.length === 0 || (editing === 0 && legs.length === 1))

  function legKg(leg: LegValues) {
    const grams = legGrams(leg)
    return grams === null ? '–' : formatKg(grams)
  }

  function estimateNote() {
    if (legs.length === 0) return 'Estimate appears once you add how you travelled.'
    if (showGap) {
      return `Transport ${legs.length} ends at ${lastEnd}. The journey ends at ${toName}: add the next transport.`
    }
    if (journeyGrams(legs) === null) {
      return 'Add the distance of each transport to see the full estimate.'
    }
    if (legs.every((leg) => leg.mode === 'walk' || leg.mode === 'bike')) {
      return 'A real zero: walking and cycling count as 0. It is not missing data.'
    }
    return undefined
  }

  function togglePurpose(purpose: string) {
    setPurposes((current) =>
      current.includes(purpose) ? current.filter((item) => item !== purpose) : [...current, purpose],
    )
    setEdited(true)
  }
  
  function toggleReason(reason: string) {
    const selected = reasons.includes(reason)
    setReasons((current) =>
      selected ? current.filter((item) => item !== reason) : [...current, reason],
    )
    if (reason === 'Other') {
      if (selected) setReasonNote('')
      else setNoteOpen(true)
    }
    setEdited(true)
  }

  function handleMoveUp() {
    if (editing === null || editing === 0) return
    const next = [...legs]
    const [moved] = next.splice(editing, 1)
    next.splice(editing - 1, 0, moved)
    setLegs(next)
    setEdited(true)
    setSheet(null)
  }

  function newLegDraft(): LegDraft {
    return {
      mode: null,
      sameAsJourney: allowSame,
      fromName: lastLeg ? lastEnd : fromName,
      toName: '',
      distanceKm: null,
      durationMin: null,
    }
  }

  function handleLegDone(values: LegValues) {
    if (editing === null) {
      setLegs([...legs, { key: nextKey++, ...values }])
    } else {
      setLegs(
        legs.map((leg, index) => (index === editing ? { ...leg, ...values, fromUsual: false } : leg)),
      )
    }
    setEdited(true)
    setSheet(null)
  }

  function handleLegRemove() {
    if (editing === null) return
    setLegs(legs.filter((_, index) => index !== editing))
    setEdited(true)
    setSheet(null)
  }

  useEffect(() => {
    let active = true
    listPlaces().then((result) => {
      if (!active) return
      if (result.status === 'ok') setPlaces(result.places)
      if (result.status === 'logged-out') navigate('/login', { replace: true })
    })
    return () => {
      active = false
    }
  }, [navigate])

  useEffect(() => {
    if (!usualId || restored) return
    let active = true
    listUsualJourneys().then((result) => {
      if (!active || result.status !== 'ok') return
      const usual = result.usualJourneys.find((item) => item._id === usualId)
      if (!usual) return
      const fromName = usual.fromPlaceId.name
      const toName = usual.toPlaceId.name
      const single = usual.legs.length === 1
      setFrom({ name: fromName, place: { placeId: usual.fromPlaceId._id } })
      setTo({ name: toName, place: { placeId: usual.toPlaceId._id } })
      setPurposes(usual.purposes ?? [])
      if (usual.startTime) setStartTime(usual.startTime)
      setLegs(
        usual.legs.map((leg) => ({
          key: nextKey++,
          fromUsual: true,
          mode: leg.mode,
          sameAsJourney: single && leg.fromName === fromName && leg.toName === toName,
          fromName: leg.fromName,
          toName: leg.toName,
          distanceKm: leg.distanceKm,
          durationMin: leg.durationMin,
          estimated: leg.distanceSource === 'estimated',
          carType: leg.carType ?? null,
          people: leg.people ?? null,
        })),
      )
    })
    return () => {
      active = false
    }
  }, [usualId, restored])

  useEffect(() => {
    if (!editId || restored) return
    let active = true
    getJourney(editId).then((result) => {
      if (!active) return
      if (result.status === 'logged-out') {
        navigate('/login', { replace: true })
        return
      }
      if (result.status !== 'ok' || result.journey.source === 'skipped') {
        navigate('/today', { replace: true })
        return
      }
      const journey = result.journey
      const toPlace = (placeId: string | null, name: string): JourneyPlace =>
        placeId ? { placeId } : { name, save: false }
      const single = journey.legs.length === 1
      setDate(journey.date)
      setStartTime(journey.startTime ?? '')
      setFrom({ name: journey.fromName, place: toPlace(journey.fromPlaceId, journey.fromName) })
      setTo({ name: journey.toName, place: toPlace(journey.toPlaceId, journey.toName) })
      setPurposes(journey.purposes ?? [])
      setReasons(journey.reasons)
      setReasonNote(journey.reasonNote ?? '')
      setLegs(
        journey.legs.map((leg) => ({
          key: nextKey++,
          mode: leg.mode,
          sameAsJourney: single && leg.fromName === journey.fromName && leg.toName === journey.toName,
          fromName: leg.fromName,
          toName: leg.toName,
          distanceKm: leg.distanceKm,
          durationMin: leg.durationMin,
          estimated: leg.distanceSource === 'estimated',
          carType: leg.carType ?? null,
          people: leg.people ?? null,
        })),
      )
    })
    return () => {
      active = false
    }
  }, [editId, navigate, restored])

  useEffect(() => {
    if (!restored) return
    clearDraft()
    window.history.replaceState({}, '')
  }, [restored])

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(null), 5000)
    return () => clearTimeout(timer)
  }, [notice])

  function handlePick(picked: PickedPlace) {
    if (picking === 'from') setFrom(picked)
    if (picking === 'to') setTo(picked)
    setEdited(true)
    setPicking(null)
  }

  return (
    <main className="new-journey">
      <header className="new-journey__bar">
        <button
          type="button"
          className="new-journey__close"
          aria-label="Close"
          onClick={handleClose}
        >
          <img src={closeIcon} alt="" width={44} height={44} />
        </button>
        <h1 className="new-journey__title">
          {isEdit ? 'Edit journey' : isChange ? `Change for ${pastDay ? 'that day' : 'today'}` : 'New journey'}
        </h1>
      </header>

      <div className="new-journey__content">
        {isChange && (
          <div className="new-journey__info">
            <span
              className="new-journey__info-icon"
              aria-hidden="true"
              style={{ maskImage: `url("${infoIcon}")`, WebkitMaskImage: `url("${infoIcon}")` }}
            />
            <div>
              <p className="new-journey__info-title">Pre-filled from your usual journey</p>
              <p className="new-journey__info-body">
                Change what was different. Your usual journey stays the same.
              </p>
            </div>
          </div>
        )}

        {deleteFailed && (
          <Banner
            title="Couldn’t delete your journey"
            body="Check your connection and try again."
          />
        )}

        {sessionEnded && (
          <div className="new-journey__session">
            <Banner
              title="Your session ended"
              body="Log in again to keep going. We’ll keep what you entered where we can."
            />
            <div>
              <Button variant="secondary" size="small" onClick={goToLogin}>
                Log in again
              </Button>
            </div>
          </div>
        )}

        {saveFailed && (
          <Banner title="Couldn’t save" body="Nothing you entered is lost. Tap Save to try again." />
        )}

        <div className="new-journey__when">
          <DateField
            id="journey-date"
            label="Date"
            value={date}
            onChange={(value) => {
              setDate(value)
              setEdited(true)
            }}
          />
          <TimeField
            id="journey-start"
            label="Start"
            placeholder="Not set"
            value={startTime}
            onChange={(value) => {
              setStartTime(value)
              setEdited(true)
            }}
          />
        </div>

        {canRepeat && (
          <div className="new-journey__repeat">
            <label className="leg-sheet__check">
              <input
                type="checkbox"
                className="leg-sheet__checkbox"
                checked={repeat}
                onChange={(event) => {
                  setRepeat(event.target.checked)
                  setEdited(true)
                }}
              />
              Repeat this journey
            </label>
            {repeat ? (
              <>
                <p className="new-journey__section-label" id="journey-days-label">
                  Usual days
                </p>
                <div
                  className="new-journey__days"
                  role="group"
                  aria-labelledby="journey-days-label"
                  ref={daysRef}
                >
                  {DAYS.map((day) => (
                    <Chip
                      key={day.id}
                      label={day.short}
                      accessibleLabel={day.long}
                      selected={repeatDays.includes(day.id)}
                      onClick={() => toggleDay(day.id)}
                    />
                  ))}
                </div>
                {errors.days ? (
                  <p className="new-journey__error">{errors.days}</p>
                ) : (
                  <p className="new-journey__hint">
                    Starts today, {todayLabel()}. Moves asks about it after each journey on these
                    days and never records it by itself. You’ll find it in Me → Usual journeys and
                    in Upcoming journeys.
                  </p>
                )}
              </>
            ) : (
              <p className="new-journey__hint">Choose the days it repeats.</p>
            )}
          </div>
        )}

        <PlaceField
          id="journey-from"
          label="From"
          value={from?.name ?? null}
          helper={placeHelper(from, canRepeat && repeat)}
          error={errors.from}
          buttonRef={fromRef}
          onClick={() => setPicking('from')}
        />
        <PlaceField
          id="journey-to"
          label="To"
          value={to?.name ?? null}
          helper={placeHelper(to, canRepeat && repeat)}
          error={errors.to}
          buttonRef={toRef}
          onClick={() => setPicking('to')}
        />

        <section className="new-journey__section" aria-labelledby="journey-travelled">
          <h2 id="journey-travelled" className="new-journey__section-label">
            How you travelled
          </h2>
          {errors.legs && <p className="new-journey__error">{errors.legs}</p>}

          {legs.length === 0 && !errors.legs && (
            <p className="new-journey__hint">
              Add each transport in the order you used it, for example walk, train, walk.
            </p>
          )}

          {legs.length > 0 && (
            <ol className="new-journey__legs">
              {legs.map((leg, index) => {
                const title = `${index + 1}. ${modeInfo(leg.mode).label}`
                const isLast = index === legs.length - 1
                const gapError = triedSave && showGap && isLast
                return (
                  <li key={leg.key} ref={isLast ? lastLegRef : undefined}>
                    <LegCard
                      mode={leg.mode}
                      title={leg.distanceKm !== null ? `${title} · ${formatNumber(leg.distanceKm)} km` : title}
                      detail={`${legStart(leg)} → ${legEnd(leg)}`}
                      extra={
                        gapError
                          ? `Transport ${index + 1} should end at ${toName}`
                          : [
                              leg.durationMin !== null ? `${leg.durationMin} min` : null,
                              leg.distanceKm !== null && leg.estimated ? 'distance estimated' : null,
                              PROVISIONAL_MODES.includes(leg.mode) ? 'provisional tram factor' : null,
                              leg.fromUsual ? 'from your usual journey' : null,
                            ]
                              .filter(Boolean)
                              .join(' · ') || undefined
                      }
                      invalid={gapError}
                      aside={legKg(leg)}
                      onClick={() => setSheet({ index })}
                    />
                  </li>
                )
              })}
            </ol>
          )}

          {legs.length === 1 && !showGap && (
            <p className="new-journey__hint">
              Used more than one? Add each in order, for example walk, train, walk.
            </p>
          )}

          <div className="new-journey__add" ref={addRef}>
            <Button
              variant="secondary"
              size="small"
              icon={plusIcon}
              onClick={() => setSheet({ index: null })}
            >
              Add transport
            </Button>
          </div>

        </section>

        <EstimateBox
          grams={legs.length === 0 ? undefined : journeyGrams(legs)}
          note={estimateNote()}
        />

        <section className="new-journey__section" aria-labelledby="journey-purpose">
          <h2 id="journey-purpose" className="new-journey__section-label">
            What is it for? (optional)
          </h2>
          <div className="new-journey__reasons">
            {PURPOSES.map((purpose) => (
              <Chip
                key={purpose}
                label={purpose}
                selected={purposes.includes(purpose)}
                onClick={() => togglePurpose(purpose)}
              />
            ))}
          </div>
        </section>
        
        <section className="new-journey__section" aria-labelledby="journey-reasons">
          <h2 id="journey-reasons" className="new-journey__section-label">
            Why this way? (optional)
          </h2>
          <div className="new-journey__reasons">
            {REASONS.map((reason) => (
              <Chip
                key={reason}
                label={reason}
                selected={reasons.includes(reason)}
                onClick={() => toggleReason(reason)}
              />
            ))}
          </div>
          {reasons.includes('Other') && (
            <button type="button" className="new-journey__note" onClick={() => setNoteOpen(true)}>
              {reasonNote || 'Add a note'}
            </button>
          )}
        </section>

        {isEdit && (
          <button
            type="button"
            className="new-journey__delete"
            onClick={() => setConfirmingDelete(true)}
          >
            Delete journey
          </button>
        )}
      </div>

      <footer className="new-journey__footer">
        <Button disabled={saving} onClick={handleSave}>
          {saving ? 'Saving…' : !isEdit && !(canRepeat && repeat) && isLater ? 'Plan journey' : 'Save journey'}
        </Button>
      </footer>

      {noteOpen && (
        <ReasonNoteSheet
          initial={reasonNote}
          onSave={(text) => {
            setReasonNote(text)
            setNoteOpen(false)
            setEdited(true)
          }}
          onClose={() => setNoteOpen(false)}
        />
      )}

      {sheet && (
        <LegSheet
          open
          wording="transport"
          title={editing === null ? 'Add transport' : `Transport ${editing + 1}`}
          allowSame={allowSame}
          intro={
            allowSame
              ? undefined
              : editing === null
                ? 'Choose how you travelled and where this part started and ended. It is added after the last transport.'
                : 'With two or more transports, each transport has its own From and To. “Same as the whole journey” is only offered for a single transport.'
          }
          places={places}
          pickerTitle={`Transport ${editing === null ? legs.length + 1 : editing + 1}`}
          onMoveUp={editing !== null && editing > 0 ? handleMoveUp : undefined}
          initial={editing === null ? newLegDraft() : legs[editing]}
          journeyFrom={fromName}
          journeyTo={toName}
          fromPoint={pointOf(from)}
          toPoint={pointOf(to)}
          suggestedFrom={editing === null && lastLeg ? lastEnd : fromName}
          onDone={handleLegDone}
          onRemove={editing === null ? undefined : handleLegRemove}
          onClose={() => setSheet(null)}
        />
      )}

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

      {confirmingDiscard && (
        <ConfirmDialog
          title="Discard this journey?"
          body="What you entered will be lost."
          cancelLabel="Keep editing"
          confirmLabel="Discard"
          onCancel={() => setConfirmingDiscard(false)}
          onConfirm={() => navigate(leavePath)}
        />
      )}

      {notice && <Toast message={notice} />}

      {picking && (
        <PlacePicker
          title={picking === 'from' ? 'From' : 'To'}
          places={places}
          onPick={handlePick}
          onClose={() => setPicking(null)}
        />
      )}
    </main>
  )
}
