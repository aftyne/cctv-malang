import type { Camera } from './cameras.ts'
import { nearestCameras, NEAREST_MAX_KM, type LatLng, type NearbyCamera } from './distance.ts'

export type LocateFailure = 'denied' | 'timeout' | 'unavailable' | 'unsupported'

export type LocateResult = { status: 'found'; position: LatLng } | { status: LocateFailure }

/** The part of navigator.geolocation this uses; tests pass a fake. */
export type GeolocationLike = Pick<Geolocation, 'getCurrentPosition'>

// The browser's own timeout only starts once permission is granted; a prompt that is dismissed without an answer
// (Firefox) or left open never calls back at all. The guard ends the wait either way.
export const LOCATE_TIMEOUT_MS = 10_000
export const LOCATE_GUARD_MS = 20_000

// GeolocationPositionError codes, spelled out because the constants live on a class Node doesn't have.
const PERMISSION_DENIED = 1
const TIMEOUT = 3

export function locateUser(geolocation: GeolocationLike | undefined, guardMs = LOCATE_GUARD_MS): Promise<LocateResult> {
  if (!geolocation) return Promise.resolve({ status: 'unsupported' })
  return new Promise((resolve) => {
    let settled = false
    const settle = (result: LocateResult) => {
      if (settled) return
      settled = true
      clearTimeout(guard)
      resolve(result)
    }
    const guard = setTimeout(() => settle({ status: 'timeout' }), guardMs)
    try {
      geolocation.getCurrentPosition(
        (p) => settle({ status: 'found', position: { lat: p.coords.latitude, lng: p.coords.longitude } }),
        (e) => settle({ status: e.code === PERMISSION_DENIED ? 'denied' : e.code === TIMEOUT ? 'timeout' : 'unavailable' }),
        // Network or Wi-Fi location is plenty to rank cameras and comes back much faster than a GPS fix.
        { enableHighAccuracy: false, timeout: LOCATE_TIMEOUT_MS, maximumAge: 60_000 },
      )
    } catch {
      settle({ status: 'unavailable' })
    }
  })
}

export function browserGeolocation(): GeolocationLike | undefined {
  return 'geolocation' in navigator ? navigator.geolocation : undefined
}

export type NearestFailure = LocateFailure | 'none-nearby'

export type NearestState =
  | { status: 'idle' }
  | { status: 'locating' }
  | { status: 'found'; origin: LatLng; results: NearbyCamera[] }
  | { status: 'failed'; reason: NearestFailure }

export function nearestState(cameras: readonly Camera[], located: LocateResult): NearestState {
  if (located.status !== 'found') return { status: 'failed', reason: located.status }
  const results = nearestCameras(cameras, located.position)
  if (results.length === 0) return { status: 'failed', reason: 'none-nearby' }
  return { status: 'found', origin: located.position, results }
}

export function nearestFailureMessage(reason: NearestFailure): string {
  switch (reason) {
    case 'denied':
      return 'Izin lokasi ditolak. Aktifkan lokasi di pengaturan browser.'
    case 'timeout':
    case 'unavailable':
      return 'Lokasi tidak ditemukan. Pastikan lokasi perangkat aktif, lalu coba lagi.'
    case 'unsupported':
      return 'Browser ini tidak mendukung lokasi.'
    case 'none-nearby':
      return `Tidak ada kamera dalam ${NEAREST_MAX_KM} km.`
  }
}
