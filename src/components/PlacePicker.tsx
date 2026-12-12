import { useEffect, useRef, useState } from 'react'
import closeIcon from '../assets/icon-close.svg'
import placeIcon from '../assets/icon-place.svg'
import plusIcon from '../assets/icon-plus.svg'
import searchIcon from '../assets/icon-search.svg'
import type { JourneyPlace } from '../api/journeys'
import type { Place } from '../api/places'
import { searchPlaces, type FoundPlace } from '../api/photon'
import Button from './Button'
import TextField from './TextField'
import './PlacePicker.css'

export type PickedPlace = { name: string; place: JourneyPlace }

type PlacePickerProps = {
  title: string
  places: Place[]
  onPick: (picked: PickedPlace) => void
  onClose: () => void
  nameOnly?: boolean
  addsToMyPlaces?: boolean
  suggestions?: { label: string; name: string }[]
}

export default function PlacePicker({
  title,
  places,
  onPick,
  onClose,
  nameOnly = false,
  addsToMyPlaces = false,
  suggestions,
}: PlacePickerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [query, setQuery] = useState('')
  const [newName, setNewName] = useState<string | null>(null)
  const [step, setStep] = useState<'list' | 'results' | 'name'>('list')
  const [found, setFound] = useState<FoundPlace[] | null>(null)
  const [findFailed, setFindFailed] = useState(false)
  const [chosen, setChosen] = useState<FoundPlace | null>(null)
  const [placeName, setPlaceName] = useState('')
  const [placeNameError, setPlaceNameError] = useState<string | undefined>()
  const [newPoint, setNewPoint] = useState<{ address: string; lat: number; lon: number } | null>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) {
      dialog.showModal()
      dialog.focus()
    }
  }, [])

  const typed = query.trim()
  const search = typed.toLowerCase()
  const matches = search
    ? places.filter(
        (place) =>
          place.name.toLowerCase().includes(search) ||
          (place.address ?? '').toLowerCase().includes(search),
      )
    : places
  const exactMatch = places.find((place) => place.name.toLowerCase() === search)
  const canAddNew = typed !== '' && !exactMatch

  function pickSaved(place: Place) {
    onPick({ name: place.name, place: { placeId: place._id } })
  }

  async function findAddress(text: string) {
    setStep('results')
    setFound(null)
    setFindFailed(false)
    const result = await searchPlaces(text)
    if (result.status === 'ok') {
      setFound(result.places)
    } else {
      setFound([])
      setFindFailed(true)
    }
  }

  function chooseFound(item: FoundPlace) {
    if (!addsToMyPlaces) {
      setNewName(item.label.split(',')[0].slice(0, 60))
      setNewPoint({ address: item.label, lat: item.lat, lon: item.lon })
      setStep('list')
      return
    }
    setChosen(item)
    setPlaceName(item.label.split(',')[0].slice(0, 60))
    setPlaceNameError(undefined)
    setStep('name')
  }

  function addFound() {
    if (!chosen) return
    const trimmed = placeName.trim()
    if (!trimmed) {
      setPlaceNameError('Enter a name for this place.')
      return
    }
    if (places.some((place) => place.name.toLowerCase() === trimmed.toLowerCase())) {
      setPlaceNameError('You already have a place with this name.')
      return
    }
    onPick({
      name: trimmed,
      place: { name: trimmed, save: true, address: chosen.label, lat: chosen.lat, lon: chosen.lon },
    })
  }

  function chooseNew(name: string) {
    if (nameOnly && !addsToMyPlaces) {
      onPick({ name, place: { name, save: false } })
      return
    }
    findAddress(name)
  }

  function submitSearch() {
    if (exactMatch) pickSaved(exactMatch)
    else if (canAddNew && matches.length === 0) chooseNew(typed)
  }

  return (
    <dialog
      ref={dialogRef}
      tabIndex={-1}
      className="place-picker"
      aria-labelledby="place-picker-title"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <header className="place-picker__bar">
        <button type="button" className="place-picker__close" aria-label="Close" onClick={onClose}>
          <img src={closeIcon} alt="" width={44} height={44} />
        </button>
        <h2 id="place-picker-title" className="place-picker__title">
          {title}
        </h2>
      </header>

      {step === 'results' ? (
        <div className="place-picker__content">
          <section className="place-picker__section" aria-labelledby="place-picker-found">
            <h3 id="place-picker-found" className="place-picker__heading">
              Pick the closest result
            </h3>
            {found === null ? (
              <p className="place-picker__empty">Searching…</p>
            ) : found.length > 0 ? (
              <ul className="place-picker__list">
                {found.map((item) => (
                  <li key={`${item.lat},${item.lon},${item.label}`}>
                    <button type="button" className="place-picker__row" onClick={() => chooseFound(item)}>
                      <img src={placeIcon} alt="" width={20} height={20} />
                      <span className="place-picker__text">
                        <span className="place-picker__name">{item.label}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="place-picker__empty">
                {findFailed
                  ? 'Search isn’t available right now. Try again in a moment.'
                  : `No result for “${typed}”. Try a street, a district or the town nearby: an approximate point is enough.`}
              </p>
            )}
          </section>
          <p className="place-picker__note">
            Results come from Photon (OpenStreetMap data). Moves keeps only an approximate point
            (about 100 m).
          </p>
          <div className="place-picker__actions">
            <Button variant="secondary" onClick={() => setStep('list')}>
              Back
            </Button>
          </div>
        </div>
      ) : step === 'name' && chosen ? (
        <div className="place-picker__content">
          <section className="place-picker__section" aria-labelledby="place-picker-chosen">
            <h3 id="place-picker-chosen" className="place-picker__heading">
              Selected place
            </h3>
            <div className="place-picker__row place-picker__row--static">
              <img src={placeIcon} alt="" width={20} height={20} />
              <span className="place-picker__text">
                <span className="place-picker__name">{chosen.label}</span>
              </span>
            </div>
          </section>
          <TextField
            id="place-new-name"
            label="Name"
            placeholder="For example Home"
            autoComplete="off"
            error={placeNameError}
            value={placeName}
            onChange={(value) => {
              setPlaceName(value.slice(0, 60))
              setPlaceNameError(undefined)
            }}
          />
          <p className="place-picker__note">
            It will be added to My places with an approximate point (about 100 m).
          </p>
          <div className="place-picker__actions">
            <Button onClick={addFound}>Add to My places and use</Button>
            <Button variant="secondary" onClick={() => setStep('results')}>
              Back
            </Button>
          </div>
        </div>
      ) : newName === null ? (

        <div className="place-picker__content">
          <form
            onSubmit={(event) => {
              event.preventDefault()
              submitSearch()
            }}
          >
            <TextField
              id="place-search"
              label="Search"
              placeholder="Search an address or place"
              helper="Nothing is looked up until you tap Search."
              leadingIcon={searchIcon}
              autoComplete="off"
              value={query}
              onChange={(value) => setQuery(value.slice(0, 60))}
            />
          </form>

          {suggestions && suggestions.length > 0 && (
            <section className="place-picker__section" aria-labelledby="place-picker-journey">
              <h3 id="place-picker-journey" className="place-picker__heading">
                This journey
              </h3>
              <ul className="place-picker__list">
                {suggestions.map((item) => (
                  <li key={item.label}>
                    <button
                      type="button"
                      className="place-picker__row"
                      onClick={() => onPick({ name: item.name, place: { name: item.name, save: false } })}
                    >
                      <img src={placeIcon} alt="" width={20} height={20} />
                      <span className="place-picker__text">
                        <span className="place-picker__name">{item.name}</span>
                        <span className="place-picker__detail">{item.label}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="place-picker__section" aria-labelledby="place-picker-mine">
            <h3 id="place-picker-mine" className="place-picker__heading">
              My places
            </h3>
            {matches.length > 0 ? (
              <ul className="place-picker__list">
                {matches.map((place) => (
                  <li key={place._id}>
                    <button type="button" className="place-picker__row" onClick={() => pickSaved(place)}>
                      <img src={placeIcon} alt="" width={20} height={20} />
                      <span className="place-picker__text">
                        <span className="place-picker__name">{place.name}</span>
                        {place.address && <span className="place-picker__detail">{place.address}</span>}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="place-picker__empty">
                {typed ? `No saved place matches “${typed}”.` : 'You have no saved places yet.'}
              </p>
            )}
          </section>

          {canAddNew && (
            <section className="place-picker__section" aria-labelledby="place-picker-new">
              <h3 id="place-picker-new" className="place-picker__heading">
                New place
              </h3>
              <button type="button" className="place-picker__row" onClick={() => chooseNew(typed)}>
                <img
                  src={addsToMyPlaces ? placeIcon : plusIcon}
                  alt=""
                  width={addsToMyPlaces ? 20 : 12}
                  height={addsToMyPlaces ? 20 : 12}
                />
                <span className="place-picker__text">
                  <span className="place-picker__name">{typed}</span>
                  <span className="place-picker__detail">
                    {addsToMyPlaces ? 'Search this address and add it to My places' : nameOnly ? 'Not in My places yet' : 'Search this address'}
                  </span>
                </span>
              </button>
            </section>
          )}
        </div>
      ) : (
        <div className="place-picker__content">
          <section className="place-picker__section" aria-labelledby="place-picker-selected">
            <h3 id="place-picker-selected" className="place-picker__heading">
              Selected place
            </h3>
            <div className="place-picker__row place-picker__row--static">
              <img src={placeIcon} alt="" width={20} height={20} />
              <span className="place-picker__text">
                <span className="place-picker__name">{newName}</span>
              </span>
            </div>
          </section>
          <p className="place-picker__note">
            Used for this journey only. It will not appear in My places, and it is removed with the
            journey.
          </p>
          <div className="place-picker__actions">
            <Button onClick={() => onPick({ name: newName, place: { name: newName, save: false, address: newPoint?.address, lat: newPoint?.lat, lon: newPoint?.lon } })}>
              Use once
            </Button>
            <Button
              variant="secondary"
              onClick={() => onPick({ name: newName, place: { name: newName, save: true, address: newPoint?.address, lat: newPoint?.lat, lon: newPoint?.lon } })}
            >
              Save to My places
            </Button>
          </div>
        </div>
      )}
    </dialog>
  )
}
