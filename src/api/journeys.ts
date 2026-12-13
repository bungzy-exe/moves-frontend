import type { Day } from '../data/modes'
import type { NewLeg, SavedLeg } from './usualJourneys'
import { apiFetch } from './session'

export type JourneyPlace =
  | { placeId: string }
  | {
      name: string
      save: boolean
      address?: string | null
      lat?: number | null
      lon?: number | null
    }

export type NewJourney = {
  date: string
  startTime: string | null
  from: JourneyPlace
  to: JourneyPlace
  legs: NewLeg[]
  purposes: string[]
  reasons: string[]
  reasonNote?: string
  usualJourneyId?: string | null
  repeatDays?: Day[]
}

export type Journey = {
  _id: string
  date: string
  startTime: string | null
  fromPlaceId: string | null
  fromName: string
  toPlaceId: string | null
  toName: string
  legs: SavedLeg[]
  purposes: string[]
  reasons: string[]
  reasonNote?: string
  source: 'added' | 'usual' | 'changed' | 'skipped'
  usualJourneyId: string | null
  fromNoTravel?: boolean
  planned?: boolean
  asPlanned?: boolean
}

export type SaveJourneyResult =
  | { status: 'ok'; journey: Journey }
  | { status: 'invalid' | 'already-answered' | 'not-found' | 'logged-out' | 'unreachable' }

export type UsualAnswer = 'usual' | 'skipped'

export type DeleteJourneyResult = 'ok' | 'not-found' | 'logged-out' | 'unreachable'

export type ListJourneysResult =
  | { status: 'ok'; journeys: Journey[]; planned: Journey[]; noTravel: boolean }
  | { status: 'logged-out' | 'unreachable' }

export function toDateKey(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

async function sendJourney(
  method: 'POST' | 'PUT',
  path: string,
  body?: unknown,
): Promise<SaveJourneyResult> {
  try {
    const response = await apiFetch(path, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      credentials: 'same-origin',
      body: body ? JSON.stringify(body) : undefined,
    })
    if (response.status === 400) return { status: 'invalid' }
    if (response.status === 401) return { status: 'logged-out' }
    if (response.status === 404) return { status: 'not-found' }
    if (response.status === 409) return { status: 'already-answered' }
    if (!response.ok) return { status: 'unreachable' }
    const data = (await response.json()) as { journey: Journey }
    return { status: 'ok', journey: data.journey }
  } catch {
    return { status: 'unreachable' }
  }
}

export function saveJourney(journey: NewJourney) {
  return sendJourney('POST', '/api/journeys', journey)
}

export function answerUsualJourney(usualJourneyId: string, date: string, answer: UsualAnswer) {
  return sendJourney('POST', '/api/journeys/answers', { usualJourneyId, date, answer })
}

export function updateJourney(id: string, journey: NewJourney) {
  return sendJourney('PUT', `/api/journeys/${encodeURIComponent(id)}`, journey)
}

export function restoreJourney(id: string) {
  return sendJourney('POST', `/api/journeys/${encodeURIComponent(id)}/restore`)
}

export async function getJourney(id: string): Promise<SaveJourneyResult> {
  try {
    const response = await apiFetch(`/api/journeys/${encodeURIComponent(id)}`, {
      credentials: 'same-origin',
    })
    if (response.status === 401) return { status: 'logged-out' }
    if (response.status === 404) return { status: 'not-found' }
    if (!response.ok) return { status: 'unreachable' }
    const data = (await response.json()) as { journey: Journey }
    return { status: 'ok', journey: data.journey }
  } catch {
    return { status: 'unreachable' }
  }
}

export async function deleteJourney(id: string): Promise<DeleteJourneyResult> {
  try {
    const response = await apiFetch(`/api/journeys/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      credentials: 'same-origin',
    })
    if (response.ok) return 'ok'
    if (response.status === 401) return 'logged-out'
    if (response.status === 404) return 'not-found'
    return 'unreachable'
  } catch {
    return 'unreachable'
  }
}

export async function listJourneys(date: string): Promise<ListJourneysResult> {
  try {
    const response = await apiFetch(`/api/journeys?date=${encodeURIComponent(date)}`, {
      credentials: 'same-origin',
    })
    if (response.status === 401) return { status: 'logged-out' }
    if (!response.ok) return { status: 'unreachable' }
    const data = (await response.json()) as { journeys: Journey[]; planned?: Journey[]; noTravel?: boolean }
    return { status: 'ok', journeys: data.journeys, planned: data.planned ?? [], noTravel: data.noTravel === true }
  } catch {
    return { status: 'unreachable' }
  }
}

export type NoTravelResult = 'ok' | 'has-journeys' | 'logged-out' | 'unreachable'

export async function setNoTravel(date: string, noTravel: boolean): Promise<NoTravelResult> {
  try {
    const response = await apiFetch(`/api/days/${encodeURIComponent(date)}/no-travel`, {
      method: noTravel ? 'POST' : 'DELETE',
      credentials: 'same-origin',
    })
    if (response.ok) return 'ok'
    if (response.status === 401) return 'logged-out'
    if (response.status === 409) return 'has-journeys'
    return 'unreachable'
  } catch {
    return 'unreachable'
  }
}

export type MissingDay = { date: string; recorded: number; toAnswer: number }

export type MissingDaysResult =
  | { status: 'ok'; dates: string[]; days: MissingDay[] }
  | { status: 'logged-out' | 'unreachable' }

export async function listMissingDays(today: string): Promise<MissingDaysResult> {
  try {
    const offset = new Date().getTimezoneOffset()
    const response = await apiFetch(
      `/api/days/missing?today=${encodeURIComponent(today)}&offset=${offset}`,
      { credentials: 'same-origin' },
    )
    if (response.status === 401) return { status: 'logged-out' }
    if (!response.ok) return { status: 'unreachable' }
    const data = (await response.json()) as { dates: string[]; days?: MissingDay[] }
    const days = data.days ?? data.dates.map((date) => ({ date, recorded: 0, toAnswer: 0 }))
    return { status: 'ok', dates: data.dates, days }
  } catch {
    return { status: 'unreachable' }
  }
}

export type RangeResult =
  | { status: 'ok'; journeys: Journey[]; noTravelDates: string[] }
  | { status: 'logged-out' | 'unreachable' }

export async function listJourneyRange(from: string, to: string): Promise<RangeResult> {
  try {
    const response = await apiFetch(
      `/api/journeys/range?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
      { credentials: 'same-origin' },
    )
    if (response.status === 401) return { status: 'logged-out' }
    if (!response.ok) return { status: 'unreachable' }
    const data = (await response.json()) as { journeys: Journey[]; noTravelDates: string[] }
    return { status: 'ok', journeys: data.journeys, noTravelDates: data.noTravelDates }
  } catch {
    return { status: 'unreachable' }
  }
}

export async function setLegDistance(
  journeyId: string,
  legId: string,
  distanceKm: number,
): Promise<SaveJourneyResult> {
  try {
    const response = await apiFetch(`/api/journeys/${journeyId}/legs/${legId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ distanceKm }),
    })
    if (response.status === 401) return { status: 'logged-out' }
    if (response.status === 404) return { status: 'not-found' }
    if (response.status === 400) return { status: 'invalid' }
    if (!response.ok) return { status: 'unreachable' }
    const data = (await response.json()) as { journey: Journey }
    return { status: 'ok', journey: data.journey }
  } catch {
    return { status: 'unreachable' }
  }
}

export function confirmJourney(id: string) {
  return sendJourney('POST', `/api/journeys/${encodeURIComponent(id)}/confirm`)
}

export function unconfirmJourney(id: string) {
  return sendJourney('POST', `/api/journeys/${encodeURIComponent(id)}/unconfirm`)
}

export type ListPlannedResult =
  | { status: 'ok'; planned: Journey[] }
  | { status: 'logged-out' | 'unreachable' }

export async function listPlanned(): Promise<ListPlannedResult> {
  try {
    const response = await apiFetch('/api/journeys/upcoming', { credentials: 'same-origin' })
    if (response.status === 401) return { status: 'logged-out' }
    if (!response.ok) return { status: 'unreachable' }
    const data = (await response.json()) as { planned: Journey[] }
    return { status: 'ok', planned: data.planned }
  } catch {
    return { status: 'unreachable' }
  }
}
