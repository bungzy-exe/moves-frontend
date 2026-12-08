import type { Mode } from './modes'

export const EMISSION_SOURCE = 'UBA Austria 2024'

export const GRAMS_PER_KM: Record<Mode, number> = {
  walk: 0,
  bike: 0,
  bus: 54.5,
  train: 8.3,
  tram: 39,
  car: 249.3,
}

export const PROVISIONAL_MODES: Mode[] = ['tram']

type LegForEmissions = { mode: Mode; distanceKm: number | null }

export function legGrams(leg: LegForEmissions) {
  const factor = GRAMS_PER_KM[leg.mode]
  if (factor === 0) return 0
  return leg.distanceKm === null ? null : leg.distanceKm * factor
}

export function journeyGrams(legs: LegForEmissions[]) {
  let total = 0
  for (const leg of legs) {
    const grams = legGrams(leg)
    if (grams === null) return null
    total += grams
  }
  return total
}

export function formatKg(grams: number) {
  if (grams === 0) return '0 kg'
  const kg = grams / 1000
  const digits = kg < 0.1 ? 2 : 1
  const text = kg.toLocaleString('en-GB', { maximumFractionDigits: digits })
  return `${text === '0' ? '0.01' : text} kg`
}

export function carGrams(distanceKm: number) {
  return distanceKm * GRAMS_PER_KM.car
}
