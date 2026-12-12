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

export type CarType = 'combustion' | 'electric'

// UBA Austria 2024, BEV (Austrian electricity incl. imports): 28.8 g electricity supply
// + 79.0 g vehicle production, no direct emissions.
export const ELECTRIC_CAR_GRAMS_PER_KM = 107.8

export const ELECTRIC_CAR_TEXT =
  'Electric car: 107.8 g CO₂e per km (UBA Austria 2024: 28.8 g electricity supply, Austrian mix incl. imports, plus 79.0 g making the car; no exhaust emissions).'
export const CAR_PEOPLE_TEXT =
  'People in the car: the car’s CO₂e is divided by the number of people, you included. An assumption of Moves, not a UBA figure.'

type LegForEmissions = {
  mode: Mode
  distanceKm: number | null
  carType?: CarType | null
  people?: number | null
}

export function legFactor(leg: Pick<LegForEmissions, 'mode' | 'carType'>) {
  return leg.mode === 'car' && leg.carType === 'electric'
    ? ELECTRIC_CAR_GRAMS_PER_KM
    : GRAMS_PER_KM[leg.mode]
}

export function legPeople(leg: Pick<LegForEmissions, 'mode' | 'people'>) {
  return leg.mode === 'car' && leg.people && leg.people > 1 ? leg.people : 1
}

export function legGrams(leg: LegForEmissions) {
  const factor = legFactor(leg)
  if (factor === 0) return 0
  return leg.distanceKm === null ? null : (leg.distanceKm * factor) / legPeople(leg)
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
