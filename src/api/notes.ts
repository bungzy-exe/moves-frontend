export const NOTE_REASONS = [
  'Short on time',
  'Cost',
  'No other way',
  'Carrying things',
  'Weather',
  'My usual way',
  'Other',
] as const

export type NoteReason = (typeof NOTE_REASONS)[number]

export type NoteLink = { kind: 'week' } | { kind: 'day'; date: string } | { kind: 'trip'; journeyId: string }

export type WeekNote = {
  _id: string
  weekStart: string
  reasons: NoteReason[]
  text: string
  linkKind: 'week' | 'day' | 'trip'
  linkDate: string | null
  linkJourneyId: string | null
  dismissed: boolean
}

export type NoteInput = { reasons: NoteReason[]; text: string; link: NoteLink }

type Result<T> = { status: 'ok'; value: T } | { status: 'logged-out' | 'unreachable' | 'invalid' }

async function request<T>(path: string, method: string, body?: unknown): Promise<Result<T>> {
  try {
    const response = await fetch(path, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      credentials: 'same-origin',
      body: body ? JSON.stringify(body) : undefined,
    })
    if (response.status === 401) return { status: 'logged-out' }
    if (response.status === 400) return { status: 'invalid' }
    if (!response.ok) return { status: 'unreachable' }
    if (response.status === 204) return { status: 'ok', value: undefined as T }
    return { status: 'ok', value: (await response.json()) as T }
  } catch {
    return { status: 'unreachable' }
  }
}

export async function listNotes(before: string) {
  const result = await request<{ notes: WeekNote[] }>(`/api/notes?before=${encodeURIComponent(before)}`, 'GET')
  return result.status === 'ok' ? { status: 'ok' as const, notes: result.value.notes } : result
}

export async function saveNote(weekStart: string, note: NoteInput) {
  const result = await request<{ note: WeekNote }>(`/api/notes/${weekStart}`, 'PUT', note)
  return result.status === 'ok' ? { status: 'ok' as const, note: result.value.note } : result
}

export async function dismissNote(weekStart: string) {
  const result = await request<{ note: WeekNote }>(`/api/notes/${weekStart}/dismiss`, 'POST')
  return result.status === 'ok' ? { status: 'ok' as const, note: result.value.note } : result
}

export async function deleteNote(weekStart: string) {
  const result = await request<undefined>(`/api/notes/${weekStart}`, 'DELETE')
  return result.status
}

export function noteToInput(note: WeekNote): NoteInput {
  let link: NoteLink = { kind: 'week' }
  if (note.linkKind === 'day' && note.linkDate) link = { kind: 'day', date: note.linkDate }
  if (note.linkKind === 'trip' && note.linkJourneyId) link = { kind: 'trip', journeyId: note.linkJourneyId }
  return { reasons: note.reasons, text: note.text, link }
}
