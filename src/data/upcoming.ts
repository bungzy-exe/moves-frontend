import { toDateKey, type Journey } from '../api/journeys'
import type { UsualJourney } from '../api/usualJourneys'
import { usualJourneysOn } from './days'
import { addDays } from './week'

export type UpcomingEntry = {
  key: string
  kind: 'planned' | 'usual'
  date: string
  startTime: string | null
  fromName: string
  toName: string
  legs: Journey['legs']
  href: string
}

export function upcomingEntries(planned: Journey[], usual: UsualJourney[]): UpcomingEntry[] {
  const today = toDateKey(new Date())
  const entries: UpcomingEntry[] = planned
    .filter((journey) => journey.date > today)
    .map((journey) => ({
      key: journey._id,
      kind: 'planned' as const,
      date: journey.date,
      startTime: journey.startTime,
      fromName: journey.fromName,
      toName: journey.toName,
      legs: journey.legs,
      href: `/journeys/${journey._id}`,
    }))

  for (const journey of usual) {
    for (let offset = 1; offset <= 7; offset += 1) {
      const date = addDays(today, offset)
      if (usualJourneysOn([journey], date).length === 0) continue
      entries.push({
        key: `usual-${journey._id}`,
        kind: 'usual',
        date,
        startTime: journey.startTime,
        fromName: journey.fromPlaceId.name,
        toName: journey.toPlaceId.name,
        legs: journey.legs,
        href: `/usual/${journey._id}?date=${date}`,
      })
      break
    }
  }

  return entries.sort(
    (a, b) => a.date.localeCompare(b.date) || (a.startTime ?? '').localeCompare(b.startTime ?? ''),
  )
}