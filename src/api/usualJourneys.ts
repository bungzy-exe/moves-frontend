import type { Day, Mode } from '../data/modes'
import { apiFetch } from './session'

export type NewLeg = {
  mode: Mode
  fromName: string
  toName: string
  distanceKm: number | null
  durationMin: number | null
  distanceSource: 'estimated' | 'calculated' | 'entered' | null
  carType?: 'combustion' | 'electric' | null
  people?: number | null
}

export type NewUsualJourney = {
  from: { placeId: string } | { name: string; address?: string | null; lat?: number | null; lon?: number | null }
  to: { placeId: string } | { name: string; address?: string | null; lat?: number | null; lon?: number | null }
  startTime: string | null
  days: Day[]
  legs: NewLeg[]
  purposes: string[]
}

export type SaveResult = 'ok' | 'invalid' | 'logged-out' | 'unreachable'

export async function saveUsualJourney(journey: NewUsualJourney): Promise<SaveResult> {
  try {
    const response = await apiFetch('/api/usual-journeys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(journey),
    })
    if (response.ok) return 'ok'
    if (response.status === 400) return 'invalid'
    if (response.status === 401) return 'logged-out'
    return 'unreachable'
  } catch {
    return 'unreachable'
  }
}

export type SavedLeg = NewLeg & { _id: string }

export type UsualJourney = {
  _id: string
  fromPlaceId: { _id: string; name: string }
  toPlaceId: { _id: string; name: string }
  startTime: string | null
  days: Day[]
  legs: SavedLeg[]
  purposes: string[]
  createdAt?: string
}

export type ListResult = { status: 'ok'; usualJourneys: UsualJourney[] } | { status: 'logged-out' | 'unreachable' }

export async function listUsualJourneys(): Promise<ListResult> {
  try {
    const response = await apiFetch('/api/usual-journeys', { credentials: 'same-origin' })
    if (response.status === 401) return { status: 'logged-out' }
    if (!response.ok) return { status: 'unreachable' }
    const data = (await response.json()) as { usualJourneys: UsualJourney[] }
    return { status: 'ok', usualJourneys: data.usualJourneys }
  } catch {
    return { status: 'unreachable' }
  }
}