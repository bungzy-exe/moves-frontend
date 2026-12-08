import type { Journey } from '../api/journeys'
import type { NoteLink } from '../api/notes'
import type { UsualJourney } from '../api/usualJourneys'
import { parseDateKey, usualJourneysOn } from './days'
import { modeInfo, type Mode } from './modes'
import { addDays } from './week'

export const MIN_DAYS = 4
export const MIN_CHANGED = 2

export type ReflectWeek = {
  start: string
  elapsed: string[]
  recorded: string[]
  notRecorded: string[]
  future: string[]
  journeys: Journey[]
}

export type UsualFinding = { usual: UsualJourney; changed: string[]; of: number }
export type ModeFinding = { mode: Mode; days: string[] }

export type Comparison =
  | { kind: 'none-yet' }
  | { kind: 'needs-days'; last: ReflectWeek; current: ReflectWeek }
  | { kind: 'bars'; weeks: { week: ReflectWeek; car: number; all: number }[]; pair: string | null }

const MODE_PRIORITY: Mode[] = ['train', 'bus', 'tram', 'bike', 'car', 'walk']

export function buildWeek(
  start: string,
  today: string,
  joined: string,
  journeys: Journey[],
  noTravelDates: string[],
): ReflectWeek {
  const elapsed: string[] = []
  const recorded: string[] = []
  const notRecorded: string[] = []
  const future: string[] = []
  const inWeek = journeys.filter((journey) => journey.date >= start && journey.date <= addDays(start, 6))
  for (let index = 0; index < 7; index += 1) {
    const date = addDays(start, index)
    if (date > today) {
      future.push(date)
      continue
    }
    if (date < joined) continue
    elapsed.push(date)
    const has = inWeek.some((journey) => journey.date === date) || noTravelDates.includes(date)
    if (has) recorded.push(date)
    else if (date < today) notRecorded.push(date)
  }
  return { start, elapsed, recorded, notRecorded, future, journeys: inWeek }
}

export function usualFinding(week: ReflectWeek, usual: UsualJourney[]): UsualFinding | null {
  let best: UsualFinding | null = null
  for (const item of usual) {
    const days = week.recorded.filter((date) => usualJourneysOn([item], date).length > 0)
    const changed = days.filter((date) =>
      week.journeys.some(
        (journey) => journey.date === date && journey.usualJourneyId === item._id && journey.source === 'changed',
      ),
    )
    if (changed.length >= MIN_CHANGED && (!best || changed.length > best.changed.length)) {
      best = { usual: item, changed, of: days.length }
    }
  }
  return best
}

export function modeFinding(week: ReflectWeek): ModeFinding | null {
  const travelDays = week.recorded.filter((date) =>
    week.journeys.some((journey) => journey.date === date && journey.source !== 'skipped'),
  )
  if (travelDays.length < MIN_DAYS || travelDays.length < week.recorded.length) return null
  for (const mode of MODE_PRIORITY) {
    if (mode === 'walk') continue
    const every = travelDays.every((date) =>
      week.journeys.some(
        (journey) =>
          journey.date === date && journey.source !== 'skipped' && journey.legs.some((leg) => leg.mode === mode),
      ),
    )
    if (every) return { mode, days: travelDays }
  }
  return null
}

function pairKey(journey: Journey) {
  return [journey.fromName, journey.toName].sort().join(' ↔ ')
}

export function compareWeeks(weeks: ReflectWeek[]): Comparison {
  const current = weeks[weeks.length - 1]
  const earlier = weeks.slice(0, -1).filter((week) => week.elapsed.length > 0)
  const last = earlier[earlier.length - 1]
  const qualifying = earlier.filter((week) => week.recorded.length >= MIN_DAYS)
  if (!last && qualifying.length === 0) return { kind: 'none-yet' }
  if (current.recorded.length < MIN_DAYS || qualifying.length === 0) {
    return last ? { kind: 'needs-days', last, current } : { kind: 'none-yet' }
  }

  const shown = [...qualifying.slice(-3), current]
  const carJourneys = shown.flatMap((week) =>
    week.journeys.filter((journey) => journey.source !== 'skipped' && journey.legs.some((leg) => leg.mode === 'car')),
  )
  const counts = new Map<string, number>()
  const labels = new Map<string, string>()
  for (const journey of carJourneys) {
    counts.set(pairKey(journey), (counts.get(pairKey(journey)) ?? 0) + 1)
    if (!labels.has(pairKey(journey))) labels.set(pairKey(journey), `${journey.fromName} ↔ ${journey.toName}`)
  }
  const pair = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null

  return {
    kind: 'bars',
    pair: pair ? labels.get(pair) ?? pair : null,
    weeks: shown.map((week) => ({
      week,
      car: week.journeys.filter(
        (journey) =>
          journey.source !== 'skipped' &&
          journey.legs.some((leg) => leg.mode === 'car') &&
          (pair === null || pairKey(journey) === pair),
      ).length,
      all: week.journeys.filter((journey) => journey.source !== 'skipped').length,
    })),
  }
}

export function shortDays(dates: string[]) {
  return dates
    .map((date) => {
      const value = parseDateKey(date)
      return `${value.toLocaleDateString('en-GB', { weekday: 'short' })} ${value.getDate()}`
    })
    .join(' · ')
}

export function longDayList(dates: string[]) {
  const names = dates.map((date) => {
    const value = parseDateKey(date)
    return `${value.toLocaleDateString('en-GB', { weekday: 'short' })} ${value.getDate()}`
  })
  if (names.length <= 1) return names.join('')
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
}

export function weekdayNames(dates: string[]) {
  const names = dates.map((date) => parseDateKey(date).toLocaleDateString('en-GB', { weekday: 'long' }))
  if (names.length <= 1) return names.join('')
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
}

function dayWithMonth(date: string) {
  const value = parseDateKey(date)
  return `${value.toLocaleDateString('en-GB', { weekday: 'short' })} ${value.getDate()} ${value.toLocaleDateString('en-GB', { month: 'short' })}`
}

export function tripKind(journey: Journey) {
  if (journey.legs.some((leg) => leg.mode === 'car')) return 'car journey'
  if (journey.source === 'changed') return 'changed'
  if (journey.source === 'added') return 'added'
  return journey.legs.map((leg) => modeInfo(leg.mode).label.toLowerCase()).join(', ')
}

export function linkText(link: NoteLink, journeys: Journey[]) {
  if (link.kind === 'day') return dayWithMonth(link.date)
  if (link.kind === 'trip') {
    const trip = journeys.find((journey) => journey._id === link.journeyId)
    if (!trip) return 'A trip this week'
    return [dayWithMonth(trip.date), trip.startTime, `${trip.fromName} → ${trip.toName}`, tripKind(trip)]
      .filter(Boolean)
      .join(' · ')
  }
  return 'Whole week'
}
