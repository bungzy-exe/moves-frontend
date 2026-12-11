export type FoundPlace = { label: string; lat: number; lon: number }

export type SearchResult =
  | { status: 'ok'; places: FoundPlace[] }
  | { status: 'unreachable' }

type PhotonProperties = {
  name?: string
  street?: string
  housenumber?: string
  city?: string
  district?: string
  country?: string
  countrycode?: string
}

type PhotonResponse = {
  features: { geometry: { coordinates: [number, number] }; properties: PhotonProperties }[]
}

function labelOf(properties: PhotonProperties) {
  const street = [properties.street, properties.housenumber].filter(Boolean).join(' ')
  const parts = [properties.name, street, properties.city ?? properties.district, properties.country]
  return [...new Set(parts.filter(Boolean))].join(', ')
}

// Only the typed text and a fixed point in Upper Austria (to prefer nearby results)
// are sent. Nothing is looked up until the person taps Search.
export async function searchPlaces(query: string): Promise<SearchResult> {
  try {
    const params = new URLSearchParams({
      q: query,
      limit: '10',
      lang: 'en',
      bbox: '12.7,47.5,15.1,48.8',
    })
    const response = await fetch(`https://photon.komoot.io/api/?${params}`)
    if (!response.ok) return { status: 'unreachable' }
    const data = (await response.json()) as PhotonResponse
    const places = data.features
      .filter((feature) => feature.properties.countrycode === 'AT')
      .slice(0, 5)
      .map((feature) => ({
        label: labelOf(feature.properties),
        lon: feature.geometry.coordinates[0],
        lat: feature.geometry.coordinates[1],
    }))
    return { status: 'ok', places: places.filter((place) => place.label !== '') }
  } catch {
    return { status: 'unreachable' }
  }
}