import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { createPlace, deletePlace, listPlaces, updatePlace, type Place } from '../api/places'
import closeIcon from '../assets/icon-close.svg'
import placeIcon from '../assets/icon-place.svg'
import plusIcon from '../assets/icon-plus.svg'
import Banner from '../components/Banner'
import Button from '../components/Button'
import TextField from '../components/TextField'
import './SetupPage.css'
import './MyPlacesPage.css'
import { searchPlaces, type FoundPlace } from '../api/photon'
import searchIcon from '../assets/icon-search.svg'
import { listUsualJourneys, type UsualJourney } from '../api/usualJourneys'
import ConfirmDialog from '../components/ConfirmDialog'
import editIcon from '../assets/icon-edit.svg'
import trashIcon from '../assets/icon-trash.svg'


export default function MyPlacesPage() {
  const navigate = useNavigate()
  const [places, setPlaces] = useState<Place[] | null>(null)
  const [unreachable, setUnreachable] = useState(false)
  const [editing, setEditing] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [usual, setUsual] = useState<UsualJourney[]>([])
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [nameError, setNameError] = useState<string | undefined>()
  const [locationError, setLocationError] = useState<string | undefined>()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<FoundPlace[] | null>(null)
  const [picked, setPicked] = useState<FoundPlace | null>(null)
  const [searching, setSearching] = useState(false)
  const [searchFailed, setSearchFailed] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)

    useEffect(() => {
    listPlaces().then((result) => {
      if (result.status === 'ok') setPlaces(result.places)
      else if (result.status === 'logged-out') navigate('/login', { replace: true })
      else setUnreachable(true)
    })
    listUsualJourneys().then((result) => {
      if (result.status === 'ok') setUsual(result.usualJourneys)
    })
  }, [navigate])

    function openEditor(place?: Place) {
    setEditingId(place?._id ?? null)
    setName(place?.name ?? '')
    setNameError(undefined)
    setQuery(place?.address ?? '')
    setResults(null)
    setPicked(
      place && place.address && place.lat != null && place.lon != null
        ? { label: place.address, lat: place.lat, lon: place.lon }
        : null,
    )
    setSearchFailed(false)
    setSaveFailed(false)
    setDeleteError(null)
    setLocationError(undefined)
    setEditing(true)
  }

    async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const typed = query.trim()
    if (typed.length < 3 || searching) return
    setSearching(true)
    setSearchFailed(false)
    setResults(null)
    const result = await searchPlaces(typed)
    setSearching(false)
    if (result.status === 'ok') setResults(result.places)
    else setSearchFailed(true)
  }

  function pick(found: FoundPlace) {
    setPicked(found)
    setQuery(found.label)
    setResults(null)
  }


    async function handleSave() {
    if (saving) return

    const trimmed = name.trim()
    if (!trimmed) {
      setNameError('Enter a name for this place.')
      return
    }
    if (
      (places ?? []).some(
        (place) => place._id !== editingId && place.name.toLowerCase() === trimmed.toLowerCase(),
      )
    ) {
      setNameError('You already have a place with this name.')
      return
    }

    if (!picked) {
      setLocationError('Search and pick a place, so Moves has an approximate point to work with.')
      return
    }

    setSaving(true)
    setSaveFailed(false)
    const input = {
      name: trimmed,
      address: picked.label,
      lat: picked.lat,
      lon: picked.lon,
    }
    const result = editingId ? await updatePlace(editingId, input) : await createPlace(input)
    setSaving(false)

    if (result.status === 'ok') {
      const saved = result.place
      setPlaces(
        editingId
          ? (places ?? []).map((place) => (place._id === editingId ? saved : place))
          : [...(places ?? []), saved],
      )
      setEditing(false)
    } else if (result.status === 'logged-out') {
      navigate('/login', { replace: true })
    } else {
      setSaveFailed(true)
    }
  }

    const usedBy = editingId
    ? usual.filter(
        (journey) => journey.fromPlaceId._id === editingId || journey.toPlaceId._id === editingId,
      )
    : []

      function askDelete(place: Place) {
    setEditingId(place._id)
    setName(place.name)
    setDeleteError(null)
    setConfirmDelete(true)
  }

  function isUsed(place: Place) {
    return usual.some(
      (journey) => journey.fromPlaceId._id === place._id || journey.toPlaceId._id === place._id,
    )
  }

  async function handleDelete() {
    if (!editingId || deleting) return
    setDeleting(true)
    const result = await deletePlace(editingId)
    setDeleting(false)
    setConfirmDelete(false)

    if (result === 'ok' || result === 'not-found') {
      setPlaces((places ?? []).filter((place) => place._id !== editingId))
      setEditing(false)
    } else if (result === 'logged-out') {
      navigate('/login', { replace: true })
    } else if (result === 'in-use') {
      setDeleteError('This place is used in a usual journey. Change that journey first.')
    } else {
      setDeleteError('Check your connection and try again.')
    }
  }

  if (editing) {
    return (
      <div className="setup">
        <header className="my-places__bar">
          <button
            type="button"
            className="my-places__close"
            aria-label="Close"
            disabled={saving}
            onClick={() => setEditing(false)}
          >
            <img src={closeIcon} alt="" width={44} height={44} />
          </button>
            <h1 className="my-places__bar-title">{editingId ? 'Edit place' : 'New place'}</h1>
        </header>

        <div className="setup__content">
            <div className="setup__form">
                {saveFailed && (
                    <Banner title="Couldn’t save this place" body="Check your connection and try again." />
          )}

          <TextField
              id="place-name"
              label="Name"
              placeholder="For example Home"
              autoComplete="off"
              error={nameError}
              readOnly={saving}
              value={name}
              onChange={(value) => {
                setName(value.slice(0, 60))
                setNameError(undefined)
              }}
            />
                        <form className="my-places__search" onSubmit={handleSearch} noValidate>
              <TextField
                id="place-search"
                label="Location"
                placeholder="Search a place"
                error={locationError}
                leadingIcon={searchIcon}
                autoComplete="off"
                readOnly={saving}
                helper={
                  picked
                    ? `Approximate point saved: ${picked.lat.toFixed(3)}° N, ${picked.lon.toFixed(3)}° E (about 100 m). Moves keeps only this rounded point, not the exact address.`
                    : 'Tap Search, then pick the closest result. Moves needs an approximate point (about 100 m) to estimate distances. Nothing is looked up until you tap Search.'
                }
                value={query}
                onChange={(value) => {
                  setQuery(value.slice(0, 100))
                  setPicked(null)
                  setLocationError(undefined)
                  setResults(null)
                  setSearchFailed(false)
                }}
              />
              <div>
                <Button
                  type="submit"
                  variant="secondary"
                  size="small"
                  disabled={searching || saving || picked !== null || query.trim().length < 3}
                >
                  {searching ? 'Searching…' : 'Search'}
                </Button>
              </div>
            </form>

            {searchFailed && (
              <Banner
                title="Search isn’t available"
                body="Try the search again in a moment. A place needs an approximate point, so it can’t be saved without one."
              />
            )}

            {results && results.length === 0 && (
              <p className="my-places__note">
                No result for “{query.trim()}”. Try a street, a district or the town nearby: an approximate point is enough.
              </p>
            )}

            {results && results.length > 0 && (
              <ul className="my-places__list">
                {results.map((found) => (
                  <li key={`${found.lat},${found.lon},${found.label}`}>
                    <button type="button" className="my-places__result" onClick={() => pick(found)}>
                      <img src={placeIcon} alt="" width={20} height={20} />
                      <span className="my-places__name">{found.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

            {editingId && usedBy.length > 0 && (
              <p className="my-places__note">
                Used in {usedBy.length} usual {usedBy.length === 1 ? 'journey' : 'journeys'}:{' '}
                {usedBy
                  .map((journey) => `${journey.fromPlaceId.name} → ${journey.toPlaceId.name}`)
                  .join(' and ')}
                . Change {usedBy.length === 1 ? 'it' : 'them'} first to delete this place.
              </p>
            )}

            {deleteError && <Banner title="Couldn’t delete this place" body={deleteError} />}

          <div className="setup__actions">
            <Button disabled={saving} onClick={handleSave}>
              {saving ? 'Saving…' : 'Save'}
            </Button>
            {editingId && (
              <button
                type="button"
                className="my-places__delete"
                disabled={saving || deleting || usedBy.length > 0}
                onClick={() => setConfirmDelete(true)}
              >
                Delete place
              </button>
            )}
          </div>
        </div>
        {confirmDelete && (
          <ConfirmDialog
            title="Delete this place?"
            body={`“${name.trim() || 'This place'}” will be removed from My places. Journeys you have already recorded keep its name.`}
            cancelLabel="Cancel"
            confirmLabel={deleting ? 'Deleting…' : 'Delete place'}
            onCancel={() => setConfirmDelete(false)}
            onConfirm={handleDelete}
          />
        )}
      </div>
    )
  }

  const hasPlaces = places !== null && places.length > 0

  return (
    <div className="setup">
      <header className="setup__bar">
        <span />
        <p className="setup__bar-title">Step 1 of 2</p>
        <button type="button" className="setup__skip" onClick={() => navigate('/today', { replace: true })}>
          Skip
        </button>
      </header>

      <div className="setup__content">
        <div className="setup__form">
          <div className="setup__intro">
            <h1 className="setup__title">My places</h1>
            <p className="setup__lead">
              Add the places you travel between, like home and work. You can change them later.
            </p>
          </div>

          {unreachable && (
            <Banner title="Couldn’t load your places" body="Check your connection and try again." />
          )}
          {deleteError && <Banner title="Couldn’t delete this place" body={deleteError} />}

          {hasPlaces && (
            <>
              <ul className="my-places__list">
                {places.map((place) => (
                  <li key={place._id} className="my-places__item">
                    <button type="button" className="my-places__result" onClick={() => openEditor(place)}>
                      <img src={placeIcon} alt="" width={20} height={20} />
                      <span className="my-places__text">
                        <span className="my-places__name">{place.name}</span>
                        {place.address && <span className="my-places__address">{place.address}</span>}
                      </span>
                    </button>
                    <button
                      type="button"
                      className="my-places__icon-button"
                      aria-label={`Edit ${place.name}`}
                      onClick={() => openEditor(place)}
                    >
                      <img src={editIcon} alt="" width={24} height={24} />
                    </button>
                    <button
                      type="button"
                      className="my-places__icon-button"
                      aria-label={`Delete ${place.name}`}
                      title={isUsed(place) ? 'Used in a usual journey' : undefined}
                      disabled={isUsed(place)}
                      onClick={() => askDelete(place)}
                    >
                      <img src={trashIcon} alt="" width={24} height={24} />
                    </button>
                  </li>
                ))}
              </ul>
              <div>
                <Button variant="secondary" size="small" icon={plusIcon} onClick={() => openEditor()}>
                  Add a place
                </Button>
              </div>
            </>
          )}
        </div>

        <div className="setup__actions">
          {hasPlaces ? (
            <Button onClick={() => navigate('/setup')}>Next</Button>
          ) : (
            <Button onClick={() => openEditor()} disabled={places === null}>
              Add a place
            </Button>
          )}
        </div>
      </div>
            {confirmDelete && (
        <ConfirmDialog
          title="Delete this place?"
          body={`“${name.trim() || 'This place'}” will be removed from My places. Journeys you have already recorded keep its name.`}
          cancelLabel="Cancel"
          confirmLabel={deleting ? 'Deleting…' : 'Delete place'}
          onCancel={() => setConfirmDelete(false)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  )
}