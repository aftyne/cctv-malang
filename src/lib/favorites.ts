import { useCallback, useSyncExternalStore } from 'react'

export const FAVORITES_KEY = 'pantau-malang:favorit'

// Anything that isn't a JSON array of strings counts as no favourites, so a corrupt value can't break the app.
export function parseFavorites(raw: string | null): string[] {
  if (raw === null) return []
  try {
    const value: unknown = JSON.parse(raw)
    if (!Array.isArray(value)) return []
    return [...new Set(value.filter((id): id is string => typeof id === 'string' && id !== ''))]
  } catch {
    return []
  }
}

export function toggleFavorite(ids: readonly string[], id: string): string[] {
  return ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]
}

// null when storage is blocked (cookies disabled, some embedded or private modes): reading it can throw.
function openStorage(): Storage | null {
  try {
    const storage = window.localStorage
    const probe = `${FAVORITES_KEY}:probe`
    storage.setItem(probe, '1')
    storage.removeItem(probe)
    return storage
  } catch {
    return null
  }
}

const storage = typeof window === 'undefined' ? null : openStorage()
const listeners = new Set<() => void>()
const EMPTY: readonly string[] = []
let cachedRaw: string | null = null
let cachedIds: readonly string[] = EMPTY

function readIds(): readonly string[] {
  if (!storage) return EMPTY
  let raw: string | null
  try {
    raw = storage.getItem(FAVORITES_KEY)
  } catch {
    return cachedIds
  }
  // useSyncExternalStore needs the same array back until the stored value changes.
  if (raw !== cachedRaw) {
    cachedRaw = raw
    cachedIds = parseFavorites(raw)
  }
  return cachedIds
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  // Stars toggled in another tab show up here too.
  const onStorage = (e: StorageEvent) => {
    if (e.key === FAVORITES_KEY || e.key === null) listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

export interface Favorites {
  /** False when localStorage can't be used: stars are hidden and the Favorit tab explains why. */
  available: boolean
  ids: readonly string[]
  /** Returns false if the change could not be saved. */
  toggle: (id: string) => boolean
}

export function useFavorites(): Favorites {
  const ids = useSyncExternalStore(subscribe, readIds, () => EMPTY)
  const toggle = useCallback((id: string) => {
    if (!storage) return false
    try {
      storage.setItem(FAVORITES_KEY, JSON.stringify(toggleFavorite(readIds(), id)))
    } catch {
      return false // quota exceeded or storage revoked mid-session
    }
    for (const listener of listeners) listener()
    return true
  }, [])
  return { available: storage !== null, ids, toggle }
}
