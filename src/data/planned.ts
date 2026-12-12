import type { Journey } from '../api/journeys'
import { formatKm, journeyDistance } from './distance'
import { modeInfo } from './modes'

export function plannedSummary(journey: Journey) {
  const km = journeyDistance(journey)
  return [
    journey.legs.map((leg) => modeInfo(leg.mode).label).join(' + '),
    km !== null ? formatKm(km) : null,
  ]
    .filter(Boolean)
    .join(' · ')
}