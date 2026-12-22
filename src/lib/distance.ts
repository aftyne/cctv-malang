import type { Camera } from './cameras.ts'

export interface LatLng {
  lat: number
  lng: number
}

export interface NearbyCamera {
  camera: Camera
  distanceKm: number
}

// Mean Earth radius (IUGG). Within a city the haversine error against the ellipsoid is well under 0.5%.
const EARTH_RADIUS_KM = 6371.0088

const toRadians = (degrees: number) => (degrees * Math.PI) / 180

/** Great-circle distance in km (haversine). */
export function distanceKm(a: LatLng, b: LatLng): number {
  const dLat = toRadians(b.lat - a.lat)
  const dLng = toRadians(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * Math.sin(dLng / 2) ** 2
  // min() guards against h creeping past 1 by rounding for antipodal points.
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)))
}

export const NEAREST_LIMIT = 5
export const NEAREST_MAX_KM = 10

/** The closest cameras within maxKm, nearest first; ties keep the input (A–Z) order. */
export function nearestCameras(
  cameras: readonly Camera[],
  origin: LatLng,
  { limit = NEAREST_LIMIT, maxKm = NEAREST_MAX_KM } = {},
): NearbyCamera[] {
  return cameras
    .map((camera) => ({ camera, distanceKm: distanceKm(origin, camera) }))
    .filter((c) => c.distanceKm <= maxKm)
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, limit)
}

const KM_FORMAT = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

/** One decimal with the Indonesian decimal comma: 1.25 → "1,3 km". */
export function formatKm(km: number): string {
  return `${KM_FORMAT.format(km)} km`
}
