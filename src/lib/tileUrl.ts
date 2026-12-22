// Shared by the map and vite.config.ts, which adds a preconnect to the tile server so tiles don't wait on a new connection.
export const DEFAULT_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'

/** The origin to preconnect to, or null when the host itself is a template (e.g. {s}.tile…) or the URL is invalid. */
export function tileOrigin(tileUrl: string): string | null {
  const match = /^(https?:\/\/[^/{}]+)(\/|$)/.exec(tileUrl)
  return match ? match[1] : null
}
