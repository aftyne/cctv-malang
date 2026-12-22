import { useSyncExternalStore, type MouseEvent } from 'react'

export type Route = 'peta' | 'perbandingan'

export const ROUTE_PATHS: Record<Route, string> = {
  peta: '/',
  perbandingan: '/perbandingan',
}

/** The page for a pathname. Anything that isn't /perbandingan (with or without a trailing slash) is the map. */
export function routeFor(pathname: string): Route {
  return pathname.replace(/\/+$/, '').toLowerCase() === ROUTE_PATHS.perbandingan ? 'perbandingan' : 'peta'
}

// pushState fires no event, so navigate() announces its own changes on this one.
const NAVIGATE_EVENT = 'pantau:navigate'

function subscribe(onChange: () => void): () => void {
  window.addEventListener('popstate', onChange)
  window.addEventListener(NAVIGATE_EVENT, onChange)
  return () => {
    window.removeEventListener('popstate', onChange)
    window.removeEventListener(NAVIGATE_EVENT, onChange)
  }
}

export function useRoute(): Route {
  return useSyncExternalStore(subscribe, () => routeFor(location.pathname))
}

export function navigate(route: Route): void {
  const path = ROUTE_PATHS[route]
  if (location.pathname !== path || location.search !== '') history.pushState(null, '', path)
  window.dispatchEvent(new Event(NAVIGATE_EVENT))
}

/** A plain left click that the page should handle itself; modified clicks keep opening a new tab or window. */
export function isPlainClick(
  e: Pick<MouseEvent, 'button' | 'metaKey' | 'ctrlKey' | 'shiftKey' | 'altKey' | 'defaultPrevented'>,
): boolean {
  return !e.defaultPrevented && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey
}
