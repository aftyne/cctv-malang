import { describe, expect, it } from 'vitest'
import { snapshot } from '../data/index.ts'
import type { Camera } from './cameras.ts'
import { distanceKm, formatKm, nearestCameras } from './distance.ts'

const camera = (id: string, lat: number, lng: number): Camera => ({ id, name: id, address: '', lat, lng, districtId: 2 })

describe('distanceKm', () => {
  it('is zero for the same point', () => {
    expect(distanceKm({ lat: -7.98, lng: 112.63 }, { lat: -7.98, lng: 112.63 })).toBe(0)
  })

  it('gives one degree of latitude, or of longitude on the equator, as about 111.195 km', () => {
    expect(distanceKm({ lat: 0, lng: 0 }, { lat: 1, lng: 0 })).toBeCloseTo(111.195, 3)
    expect(distanceKm({ lat: 0, lng: 0 }, { lat: 0, lng: 1 })).toBeCloseTo(111.195, 3)
  })

  it('shrinks a degree of longitude by cos(latitude)', () => {
    const atMalang = distanceKm({ lat: -7.98, lng: 112 }, { lat: -7.98, lng: 113 })
    expect(atMalang).toBeCloseTo(111.195 * Math.cos((7.98 * Math.PI) / 180), 1)
  })

  it('is symmetric', () => {
    const a = { lat: -7.9666, lng: 112.6326 }
    const b = { lat: -7.2575, lng: 112.7521 }
    expect(distanceKm(a, b)).toBe(distanceKm(b, a))
  })

  it('matches known city distances', () => {
    // Malang (alun-alun) to Surabaya (Tugu Pahlawan): 82.8 km in a straight line.
    expect(distanceKm({ lat: -7.9826, lng: 112.6308 }, { lat: -7.2459, lng: 112.7378 })).toBeCloseTo(82.8, 0)
    // Paris to London: 343.5 km by haversine.
    expect(distanceKm({ lat: 48.8566, lng: 2.3522 }, { lat: 51.5074, lng: -0.1278 })).toBeCloseTo(343.5, 0)
  })

  it('handles antipodal points without NaN', () => {
    expect(distanceKm({ lat: 0, lng: 0 }, { lat: 0, lng: 180 })).toBeCloseTo(Math.PI * 6371.0088, 3)
  })
})

describe('nearestCameras', () => {
  const origin = { lat: 0, lng: 0 }
  // 0.01° of latitude ≈ 1.112 km.
  const cams = [camera('d', 0.04, 0), camera('a', 0.01, 0), camera('far', 0.2, 0), camera('c', 0.03, 0), camera('b', 0.02, 0)]

  it('sorts by distance and keeps at most the limit', () => {
    const result = nearestCameras(cams, origin, { limit: 3 })
    expect(result.map((r) => r.camera.id)).toEqual(['a', 'b', 'c'])
    expect(result[0].distanceKm).toBeCloseTo(1.112, 3)
  })

  it('returns 5 by default and leaves out cameras beyond 10 km', () => {
    // "far" is 22 km away, so only 4 are left.
    expect(nearestCameras(cams, origin).map((r) => r.camera.id)).toEqual(['a', 'b', 'c', 'd'])
  })

  it('includes a camera exactly at the limit and returns nothing when all are beyond it', () => {
    expect(nearestCameras(cams, origin, { maxKm: distanceKm(origin, cams[0]) }).map((r) => r.camera.id)).toEqual([
      'a',
      'b',
      'c',
      'd',
    ])
    expect(nearestCameras(cams, { lat: 1, lng: 1 })).toEqual([])
  })

  it('keeps the input order for cameras at the same distance', () => {
    const tied = [camera('x', 0.01, 0), camera('y', -0.01, 0)]
    expect(nearestCameras(tied, origin).map((r) => r.camera.id)).toEqual(['x', 'y'])
  })

  it('finds the 5 closest snapshot cameras, same as a brute-force sort', () => {
    const alunAlun = { lat: -7.9826, lng: 112.6308 }
    const result = nearestCameras(snapshot.cameras, alunAlun)
    const brute = [...snapshot.cameras]
      .map((c) => ({ c, d: distanceKm(alunAlun, c) }))
      .sort((x, y) => x.d - y.d)
      .slice(0, 5)
    expect(result).toHaveLength(5)
    expect(result.map((r) => r.camera.id)).toEqual(brute.map((b) => b.c.id))
    expect(result.every((r, i) => i === 0 || r.distanceKm >= result[i - 1].distanceKm)).toBe(true)
    expect(result[4].distanceKm).toBeLessThan(1)
  })

  it('puts a camera first, at 0 km, when standing on it', () => {
    const target = snapshot.cameras[100]
    const [first] = nearestCameras(snapshot.cameras, target)
    expect(first.distanceKm).toBe(0)
    expect(first.camera.lat).toBe(target.lat)
    expect(first.camera.lng).toBe(target.lng)
  })
})

describe('formatKm', () => {
  it('rounds to one decimal with a decimal comma', () => {
    expect(formatKm(0)).toBe('0,0 km')
    expect(formatKm(0.04)).toBe('0,0 km')
    expect(formatKm(1.25)).toBe('1,3 km')
    expect(formatKm(3)).toBe('3,0 km')
    expect(formatKm(9.96)).toBe('10,0 km')
  })
})
