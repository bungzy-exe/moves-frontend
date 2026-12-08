const KEY = 'moves:journey-draft'
const MAX_AGE_MS = 6 * 60 * 60 * 1000

type StoredDraft<T> = { path: string; savedAt: number; data: T }

export function saveDraft<T>(path: string, data: T) {
  try {
    const stored: StoredDraft<T> = { path, savedAt: Date.now(), data }
    sessionStorage.setItem(KEY, JSON.stringify(stored))
    return true
  } catch {
    return false
  }
}

export function readDraft<T>(path: string): T | null {
  try {
    const raw = sessionStorage.getItem(KEY)
    if (!raw) return null
    const stored = JSON.parse(raw) as StoredDraft<T>
    if (stored.path !== path || Date.now() - stored.savedAt > MAX_AGE_MS) return null
    return stored.data
  } catch {
    return null
  }
}

export function clearDraft() {
  try {
    sessionStorage.removeItem(KEY)
  } catch {
    return
  }
}
