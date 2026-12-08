import type { Journey } from '../api/journeys'
import type { UsualJourney } from '../api/usualJourneys'
import { journeyDistance } from './distance'
import { carGrams, journeyGrams, legGrams, PROVISIONAL_MODES } from './emissions'
import { parseDateKey, usualJourneysOn } from './days'
import { toDateKey } from '../api/journeys'

export type DayStatus =
  | 'future'
  | 'before'
  | 'today'
  | 'recorded'
  | 'no-travel'
  | 'missing'
  | 'no-estimate'
  | 'not-recorded'

export type WeekDay = {
  date: string
  status: DayStatus
  journeys: Journey[]
  travelled: Journey[]
  openUsual: number
  grams: number
  km: number
  minutes: number
  legsWithoutDistance: number
  hasTram: boolean
}

export type WeekSummary = {
  start: string
  end: string
  days: WeekDay[]
  travelled: Journey[]
  grams: number
  countedKm: number
  totalKm: number
  minutes: number
  legsWithoutDistance: number
  percentLower: number | null
  firstWeek: boolean
}

export function addDays(date: string, days: number) {
  const value = parseDateKey(date)
  return toDateKey(new Date(value.getFullYear(), value.getMonth(), value.getDate() + days))
}

export function weekStartOf(date: string) {
  const day = (parseDateKey(date).getDay() + 6) % 7
  return addDays(date, -day)
}

function dayMonth(date: string, withMonth: boolean) {
  const value = parseDateKey(date)
  return withMonth
    ? `${value.getDate()} ${value.toLocaleDateString('en-GB', { month: 'short' })}`
    : String(value.getDate())
}

export function weekRangeText(start: string) {
  const end = addDays(start, 6)
  const sameMonth = parseDateKey(start).getMonth() === parseDateKey(end).getMonth()
  return sameMonth ? `${dayMonth(start, false)}–${dayMonth(end, true)}` : `${dayMonth(start, true)} – ${dayMonth(end, true)}`
}

export function weekTitle(start: string, today: string) {
  const current = weekStartOf(today)
  if (start === current) return `This week · ${weekRangeText(start)}`
  if (start === addDays(current, -7)) return `Last week · ${weekRangeText(start)}`
  return weekRangeText(start)
}

function legsWithoutDistance(journeys: Journey[]) {
  return journeys.reduce(
    (sum, journey) => sum + journey.legs.filter((leg) => legGrams(leg) === null).length,
    0,
  )
}

function knownMinutes(journeys: Journey[]) {
  return journeys.reduce(
    (sum, journey) => sum + journey.legs.reduce((total, leg) => total + (leg.durationMin ?? 0), 0),
    0,
  )
}

export function summariseWeek(
  start: string,
  today: string,
  joined: string,
  journeys: Journey[],
  noTravelDates: string[],
  usual: UsualJourney[],
): WeekSummary {
  const days: WeekDay[] = []
  for (let index = 0; index < 7; index += 1) {
    const date = addDays(start, index)
    const onDay = journeys.filter((journey) => journey.date === date)
    const travelled = onDay.filter((journey) => journey.source !== 'skipped')
    const answered = new Set(onDay.map((journey) => journey.usualJourneyId))
    const openUsual =
      date >= joined && date < today
        ? usualJourneysOn(usual, date).filter((item) => !answered.has(item._id)).length
        : 0
    const grams = travelled.reduce((sum, journey) => {
      const known = journey.legs.map(legGrams).filter((value): value is number => value !== null)
      return sum + known.reduce((total, value) => total + value, 0)
    }, 0)
    const km = travelled.reduce((sum, journey) => sum + (journeyDistance(journey) ?? 0), 0)
    const missingLegs = legsWithoutDistance(travelled)
    const noEstimate = travelled.length > 0 && travelled.every((journey) => journeyGrams(journey.legs) === null)

    let status: DayStatus
    if (date > today) status = 'future'
    else if (date < joined) status = 'before'
    else if (date === today) status = 'today'
    else if (noTravelDates.includes(date)) status = 'no-travel'
    else if (onDay.length === 0) status = 'not-recorded'
    else if (noEstimate) status = 'no-estimate'
    else if (openUsual > 0 || missingLegs > 0) status = 'missing'
    else status = 'recorded'

    days.push({
      date,
      status,
      journeys: onDay,
      travelled,
      openUsual,
      grams,
      km,
      minutes: knownMinutes(travelled),
      legsWithoutDistance: missingLegs,
      hasTram: travelled.some((journey) =>
        journey.legs.some((leg) => PROVISIONAL_MODES.includes(leg.mode) && leg.distanceKm !== null),
      ),
    })
  }

  const counted = days.filter((day) => day.status !== 'before' && day.status !== 'future')
  const travelled = counted.flatMap((day) => day.travelled)
  let countedKm = 0
  for (const journey of travelled) {
    for (const leg of journey.legs) {
      if (leg.distanceKm !== null && legGrams(leg) !== null) countedKm += leg.distanceKm
    }
  }
  const grams = counted.reduce((sum, day) => sum + day.grams, 0)
  const car = carGrams(countedKm)

  return {
    start,
    end: addDays(start, 6),
    days,
    travelled,
    grams,
    countedKm,
    totalKm: counted.reduce((sum, day) => sum + day.km, 0),
    minutes: counted.reduce((sum, day) => sum + day.minutes, 0),
    legsWithoutDistance: counted.reduce((sum, day) => sum + day.legsWithoutDistance, 0),
    percentLower: car >= 1000 ? Math.round((1 - grams / car) * 100) : null,
    firstWeek: joined > start && joined <= addDays(start, 6),
  }
}

export function weekKg(grams: number) {
  if (grams === 0) return '0'
  const kg = grams / 1000
  return kg < 0.05 ? kg.toFixed(2) : kg.toFixed(1)
}

export function formatDuration(minutes: number) {
  if (minutes < 60) return { value: `${minutes}`, unit: 'min' }
  const hours = Math.floor(minutes / 60)
  return { value: `${hours} h ${minutes % 60}`, unit: 'min' }
}
