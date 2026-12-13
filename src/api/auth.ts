import { apiFetch } from './session'

export type LogInResult = 'ok' | 'wrong-credentials' | 'unreachable'
export type RegisterResult = 'ok' | 'email-in-use' | 'invalid' | 'unreachable'
export type User = { id: string; email: string; createdAt?: string }

async function send(path: string, method: 'GET' | 'POST', body?: unknown): Promise<Response | null> {
  try {
    return await apiFetch(`/api/auth${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      credentials: 'same-origin',
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    return null
  }
}

export async function logIn(email: string, password: string): Promise<LogInResult> {
  const response = await send('/login', 'POST', { email, password })
  if (!response) return 'unreachable'
  if (response.ok) return 'ok'
  if (response.status === 401) return 'wrong-credentials'
  return 'unreachable'
}

export async function register(email: string, password: string): Promise<RegisterResult> {
  const response = await send('/register', 'POST', { email, password })
  if (!response) return 'unreachable'
  if (response.ok) return 'ok'
  if (response.status === 409) return 'email-in-use'
  if (response.status === 400) return 'invalid'
  return 'unreachable'
}

export async function getCurrentUser(): Promise<User | null> {
  const response = await send('/me', 'GET')
  if (!response || !response.ok) return null
  const data = (await response.json()) as { user: User }
  return data.user
}

export type CurrentUserResult =
  | { status: 'ok'; user: User }
  | { status: 'logged-out' }
  | { status: 'unreachable' }

export async function loadCurrentUser(): Promise<CurrentUserResult> {
  const response = await send('/me', 'GET')
  if (!response) return { status: 'unreachable' }
  if (response.status === 401) return { status: 'logged-out' }
  if (!response.ok) return { status: 'unreachable' }
  const data = (await response.json()) as { user: User }
  return { status: 'ok', user: data.user }
}

export async function logOut(): Promise<void> {
  await send('/logout', 'POST')
}