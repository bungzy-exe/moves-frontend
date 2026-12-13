// Notices when a signed-in visit gets a 401, so the app can ask to log in again.
const SIGNED_IN_KEY = 'moves:signed-in'
export const SESSION_ENDED_EVENT = 'moves:session-ended'

// Screens that need no session, and the journey editor, which keeps its draft and has its own message.
const NO_DIALOG = /^\/($|login|register|journeys\/new|journeys\/[^/]+\/edit)/

export async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  const response = await fetch(path, init)

  if (path === '/api/auth/logout') {
    localStorage.removeItem(SIGNED_IN_KEY)
  } else if (response.ok) {
    localStorage.setItem(SIGNED_IN_KEY, '1')
  } else if (
    response.status === 401 &&
    path !== '/api/auth/login' &&
    localStorage.getItem(SIGNED_IN_KEY) &&
    !NO_DIALOG.test(window.location.pathname)
  ) {
    window.dispatchEvent(new Event(SESSION_ENDED_EVENT))
    // Never settles, so the screen stays behind the dialog instead of jumping to the login page.
    return new Promise<Response>(() => {})
  }

  return response
}