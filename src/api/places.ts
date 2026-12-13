import { apiFetch } from './session'

export type PlaceKind = 'home' | 'work' | 'study' | 'other'

export type Place = {
  _id: string
  name: string
  address: string | null
  kind?: PlaceKind | null
  lat?: number | null
  lon?: number | null
}

export type ListPlacesResult =
  | { status: 'ok'; places: Place[] }
  | { status: 'logged-out' | 'unreachable' }

export async function listPlaces(): Promise<ListPlacesResult> {
  try {
    const response = await apiFetch('/api/places', { credentials: 'same-origin' })
    if (response.status === 401) return { status: 'logged-out' }
    if (!response.ok) return { status: 'unreachable' }
    const data = (await response.json()) as { places: Place[] }
    return { status: 'ok', places: data.places }
  } catch {
    return { status: 'unreachable' }
  }
}

export type NewPlace = {
  name: string
  address: string | null
  kind?: PlaceKind | null
  lat: number | null
  lon: number | null
}

export type CreatePlaceResult =
  | { status: 'ok'; place: Place }
  | { status: 'invalid' | 'logged-out' | 'unreachable' }

export async function createPlace(place: NewPlace): Promise<CreatePlaceResult> {
  try {
    const response = await apiFetch('/api/places', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(place),
    })
    if (response.status === 400) return { status: 'invalid' }
    if (response.status === 401) return { status: 'logged-out' }
    if (!response.ok) return { status: 'unreachable' }
    const data = (await response.json()) as { place: Place }
    return { status: 'ok', place: data.place }
  } catch {
    return { status: 'unreachable' }
  }
}

export async function updatePlace(id: string, place: NewPlace): Promise<CreatePlaceResult> {
  try {
    const response = await apiFetch(`/api/places/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(place),
    })
    if (response.status === 400) return { status: 'invalid' }
    if (response.status === 401) return { status: 'logged-out' }
    if (!response.ok) return { status: 'unreachable' }
    const data = (await response.json()) as { place: Place }
    return { status: 'ok', place: data.place }
  } catch {
    return { status: 'unreachable' }
  }
}

export type DeletePlaceResult = 'ok' | 'in-use' | 'not-found' | 'logged-out' | 'unreachable'

export async function deletePlace(id: string): Promise<DeletePlaceResult> {
  try {
    const response = await apiFetch(`/api/places/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      credentials: 'same-origin',
    })
    if (response.status === 204) return 'ok'
    if (response.status === 409) return 'in-use'
    if (response.status === 404) return 'not-found'
    if (response.status === 401) return 'logged-out'
    return 'unreachable'
  } catch {
    return 'unreachable'
  }
}
