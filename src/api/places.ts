export type Place = {
  _id: string
  name: string
  address: string | null
}

export type ListPlacesResult =
  | { status: 'ok'; places: Place[] }
  | { status: 'logged-out' | 'unreachable' }

export async function listPlaces(): Promise<ListPlacesResult> {
  try {
    const response = await fetch('/api/places', { credentials: 'same-origin' })
    if (response.status === 401) return { status: 'logged-out' }
    if (!response.ok) return { status: 'unreachable' }
    const data = (await response.json()) as { places: Place[] }
    return { status: 'ok', places: data.places }
  } catch {
    return { status: 'unreachable' }
  }
}
