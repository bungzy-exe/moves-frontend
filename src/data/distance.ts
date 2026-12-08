import type { Journey } from '../api/journeys'

export function journeyDistance(journey: Journey) {
  if (journey.legs.some((leg) => leg.distanceKm === null)) return null
  return journey.legs.reduce((sum, leg) => sum + (leg.distanceKm ?? 0), 0)
}

export function formatKm(value: number) {
  return `${value.toLocaleString('en-GB', { maximumFractionDigits: 1 })} km`
}
