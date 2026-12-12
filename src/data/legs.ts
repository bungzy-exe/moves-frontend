import { formatKg, legFactor, legGrams, legPeople, PROVISIONAL_MODES, type CarType } from './emissions'
import type { Mode } from './modes'

type Leg = {
  mode: Mode
  distanceKm: number | null
  durationMin: number | null
  carType?: CarType | null
  people?: number | null
}

export const MODE_COLORS: Record<Mode, string> = {
  walk: '#c5c9c3',
  bike: '#9fbf4a',
  bus: '#f0954a',
  train: '#8fb4ea',
  tram: '#7d6bc6',
  car: '#202e48',
}

export const ZERO_MODES: Mode[] = ['walk', 'bike']

export function formatNumber(value: number, digits = 1) {
  return value.toLocaleString('en-GB', { maximumFractionDigits: digits })
}

export function addMinutes(time: string, minutes: number) {
  const [hours, mins] = time.split(':').map(Number)
  const total = (((hours * 60 + mins + minutes) % (24 * 60)) + 24 * 60) % (24 * 60)
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

export function legStartTimes(startTime: string | null, legs: Leg[]) {
  const starts: (string | null)[] = []
  let elapsed: number | null = 0
  for (const leg of legs) {
    starts.push(startTime && elapsed !== null ? addMinutes(startTime, elapsed) : null)
    elapsed = elapsed !== null && leg.durationMin !== null ? elapsed + leg.durationMin : null
  }
  return starts
}

export function legCo2Line(leg: Leg) {
  if (leg.mode === 'walk') return '0 kg CO₂e · walking counts as 0'
  if (leg.mode === 'bike') return '0 kg CO₂e · cycling counts as 0'
  const grams = legGrams(leg)
  if (grams === null || leg.distanceKm === null) return 'CO₂e not included · no distance'
  const provisional = PROVISIONAL_MODES.includes(leg.mode) ? ' (provisional)' : ''
  const people = legPeople(leg)
  const share = people > 1 ? ` ÷ ${people} people` : ''
  return `${formatKg(grams)} CO₂e · ${formatNumber(leg.distanceKm)} km × ${formatNumber(
    legFactor(leg),
  )} g${share}${provisional}`
}
