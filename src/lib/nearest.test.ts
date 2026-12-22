import { afterEach, describe, expect, it, vi } from 'vitest'
import { snapshot } from '../data/index.ts'
import { distanceKm } from './distance.ts'
import { locateUser, nearestFailureMessage, nearestState, type GeolocationLike } from './nearest.ts'

// Positions a tester would pick by hand.
const KAYUTANGAN = { lat: -7.9797, lng: 112.6304 } // central Malang
const JAKARTA = { lat: -6.1754, lng: 106.8272 }
const BATU = { lat: -7.8671, lng: 112.5239 } // next town over: only 2 cameras within 10 km (9.76 and 9.79 km)

function allows(position: { lat: number; lng: number }): GeolocationLike {
  return {
    getCurrentPosition: (success) =>
      success({ coords: { latitude: position.lat, longitude: position.lng } } as GeolocationPosition),
  }
}

function fails(code: number): GeolocationLike {
  return { getCurrentPosition: (_success, error) => error?.({ code, message: '' } as GeolocationPositionError) }
}

afterEach(() => {
  vi.useRealTimers()
})

describe('locateUser', () => {
  it('returns the position when location is allowed', async () => {
    expect(await locateUser(allows(KAYUTANGAN))).toEqual({ status: 'found', position: KAYUTANGAN })
  })

  it('asks for a quick, not high-accuracy, fix with a timeout', async () => {
    const getCurrentPosition = vi.fn<GeolocationLike['getCurrentPosition']>((success) =>
      success({ coords: { latitude: 0, longitude: 0 } } as GeolocationPosition),
    )
    await locateUser({ getCurrentPosition })
    expect(getCurrentPosition.mock.calls[0][2]).toEqual({ enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 })
  })

  it('maps the error codes: 1 denied, 2 unavailable, 3 timeout', async () => {
    expect(await locateUser(fails(1))).toEqual({ status: 'denied' })
    expect(await locateUser(fails(2))).toEqual({ status: 'unavailable' })
    expect(await locateUser(fails(3))).toEqual({ status: 'timeout' })
  })

  it('reports unsupported without a Geolocation API', async () => {
    expect(await locateUser(undefined)).toEqual({ status: 'unsupported' })
  })

  it('reports unavailable when the call itself throws', async () => {
    const throwing: GeolocationLike = {
      getCurrentPosition: () => {
        throw new Error('blocked by permissions policy')
      },
    }
    expect(await locateUser(throwing)).toEqual({ status: 'unavailable' })
  })

  it('gives up with a timeout when the browser never answers (prompt dismissed or left open)', async () => {
    vi.useFakeTimers()
    const result = locateUser({ getCurrentPosition: () => {} }, 20_000)
    await vi.advanceTimersByTimeAsync(19_999)
    let settled = false
    void result.then(() => (settled = true))
    await Promise.resolve()
    expect(settled).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    expect(await result).toEqual({ status: 'timeout' })
  })

  it('ignores a late answer after the guard fired, and a second callback after the first', async () => {
    vi.useFakeTimers()
    let answer: (() => void) | undefined
    const result = locateUser(
      {
        getCurrentPosition: (success, error) => {
          answer = () => {
            success({ coords: { latitude: 1, longitude: 1 } } as GeolocationPosition)
            error?.({ code: 1 } as GeolocationPositionError)
          }
        },
      },
      1000,
    )
    await vi.advanceTimersByTimeAsync(1000)
    answer?.()
    expect(await result).toEqual({ status: 'timeout' })
  })
})

describe('nearestState (simulated locations)', () => {
  it('allowed in Malang: the 5 closest cameras, nearest first, each within 10 km', async () => {
    const state = nearestState(snapshot.cameras, await locateUser(allows(KAYUTANGAN)))
    if (state.status !== 'found') throw new Error(`expected found, got ${state.status}`)
    expect(state.origin).toEqual(KAYUTANGAN)
    expect(state.results).toHaveLength(5)
    const distances = state.results.map((r) => r.distanceKm)
    expect(distances).toEqual([...distances].sort((a, b) => a - b))
    for (const r of state.results) expect(r.distanceKm).toBeCloseTo(distanceKm(KAYUTANGAN, r.camera), 9)
    // Nothing left out is closer than the 5th.
    const ids = new Set(state.results.map((r) => r.camera.id))
    const others = snapshot.cameras.filter((c) => !ids.has(c.id))
    expect(Math.min(...others.map((c) => distanceKm(KAYUTANGAN, c)))).toBeGreaterThanOrEqual(distances[4])
  })

  it('allowed near the 10 km edge: lists only the cameras within 10 km, even if fewer than 5', async () => {
    const state = nearestState(snapshot.cameras, await locateUser(allows(BATU)))
    if (state.status !== 'found') throw new Error(`expected found, got ${state.status}`)
    expect(state.results.map((r) => Math.round(r.distanceKm * 100) / 100)).toEqual([9.76, 9.79])
  })

  it('far away (Jakarta): no camera within 10 km', async () => {
    const state = nearestState(snapshot.cameras, await locateUser(allows(JAKARTA)))
    expect(state).toEqual({ status: 'failed', reason: 'none-nearby' })
    expect(nearestFailureMessage('none-nearby')).toBe('Tidak ada kamera dalam 10 km.')
  })

  it('denied: the PRD message', async () => {
    const state = nearestState(snapshot.cameras, await locateUser(fails(1)))
    expect(state).toEqual({ status: 'failed', reason: 'denied' })
    expect(nearestFailureMessage('denied')).toBe('Izin lokasi ditolak. Aktifkan lokasi di pengaturan browser.')
  })

  it('timeout and unavailable: a retry message that does not claim permission was refused', async () => {
    expect(nearestState(snapshot.cameras, await locateUser(fails(3)))).toEqual({ status: 'failed', reason: 'timeout' })
    expect(nearestFailureMessage('timeout')).not.toMatch(/ditolak/)
    expect(nearestFailureMessage('unavailable')).toBe(nearestFailureMessage('timeout'))
  })
})
