import { toDateKey } from '../api/journeys'
import type { UsualJourney } from '../api/usualJourneys'
import type { Day } from './modes'

const WEEKDAYS: Day[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']

export function parseDateKey(value: string) {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function formatDayTitle(value: string) {
  const date = parseDateKey(value)
  const weekday = date.toLocaleDateString('en-GB', { weekday: 'long' })
  const month = date.toLocaleDateString('en-GB', { month: 'long' })
  return `${weekday}, ${date.getDate()} ${month}`
}

export function formatShortDay(value: string) {
  return parseDateKey(value).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
}

export function isValidDateKey(value: string | undefined): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  return toDateKey(parseDateKey(value)) === value
}

export function isPastDateKey(value: string | undefined | null): value is string {
  return isValidDateKey(value ?? undefined) && (value as string) < toDateKey(new Date())
}

export function usualJourneysOn(journeys: UsualJourney[], date: string) {
  const weekday = WEEKDAYS[parseDateKey(date).getDay()]
  return journeys.filter((journey) => {
    if (!(journey.days.length === 0 || journey.days.includes(weekday))) return false
    if (!journey.createdAt) return true
    const created = new Date(journey.createdAt)
    const createdDay = toDateKey(created)
    if (createdDay !== date) return createdDay < date
    const createdTime = `${String(created.getHours()).padStart(2, '0')}:${String(created.getMinutes()).padStart(2, '0')}`
    return journey.startTime === null || journey.startTime > createdTime
  })
}

export function dayPath(date: string) {
  return date === toDateKey(new Date()) ? '/today' : `/days/${date}`
}

export function relativeDayLabel(value: string, todayKey: string) {
  const date = parseDateKey(value)
  const short = date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
  const today = parseDateKey(todayKey)
  const yesterday = toDateKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1))
  if (value === todayKey) return `Today · ${short}`
  if (value === yesterday) return `Yesterday · ${short}`
  return short
}
