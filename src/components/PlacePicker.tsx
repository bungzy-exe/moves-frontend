import { useEffect, useRef, useState } from 'react'
import closeIcon from '../assets/icon-close.svg'
import placeIcon from '../assets/icon-place.svg'
import plusIcon from '../assets/icon-plus.svg'
import searchIcon from '../assets/icon-search.svg'
import type { JourneyPlace } from '../api/journeys'
import type { Place } from '../api/places'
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
}

export default function PlacePicker({
  title,
  places,
  onPick,
  onClose,
  nameOnly = false,
  addsToMyPlaces = false,
}: PlacePickerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [query, setQuery] = useState('')
  const [newName, setNewName] = useState<string | null>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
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

  function chooseNew(name: string) {
    if (nameOnly) onPick({ name, place: { name, save: false } })
    else setNewName(name)
  }

  function submitSearch() {
    if (exactMatch) pickSaved(exactMatch)
    else if (canAddNew && matches.length === 0) chooseNew(typed)
  }

  return (
    <dialog
      ref={dialogRef}
      className="place-picker"
      aria-labelledby="place-picker-title"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <header className="place-picker__bar">
        <button type="button" className="place-picker__close" aria-label="Close" onClick={onClose}>
          <img src={closeIcon} alt="" width={24} height={24} />
        </button>
        <h2 id="place-picker-title" className="place-picker__title">
          {title}
        </h2>
      </header>

      {newName === null ? (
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
              placeholder="Type a place name"
              helper="Pick one of My places, or type a new name."
              leadingIcon={searchIcon}
              autoComplete="off"
              value={query}
              onChange={(value) => setQuery(value.slice(0, 60))}
            />
          </form>

          <section className="place-picker__section" aria-labelledby="place-picker-mine">
            <h3 id="place-picker-mine" className="place-picker__heading">
              My places
            </h3>
            {matches.length > 0 ? (
              <ul className="place-picker__list">
                {matches.map((place) => (
                  <li key={place._id}>
                    <button type="button" className="place-picker__row" onClick={() => pickSaved(place)}>
                      <img src={placeIcon} alt="" width={24} height={24} />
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
                <img src={addsToMyPlaces ? placeIcon : plusIcon} alt="" width={24} height={24} />
                <span className="place-picker__text">
                  <span className="place-picker__name">{typed}</span>
                  <span className="place-picker__detail">
                    {addsToMyPlaces ? 'Added to My places when you save' : 'Not in My places yet'}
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
              <img src={placeIcon} alt="" width={24} height={24} />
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
            <Button onClick={() => onPick({ name: newName, place: { name: newName, save: false } })}>
              Use once
            </Button>
            <Button
              variant="secondary"
              onClick={() => onPick({ name: newName, place: { name: newName, save: true } })}
            >
              Save to My places
            </Button>
          </div>
        </div>
      )}
    </dialog>
  )
}
