import { describe, expect, it } from 'vitest'
import { snapshot } from '../data/index.ts'
import rawSnapshot from '../../data/raw/cameras-2026-12-21.json'
import { cleanCameras, countByDistrict, DISTRICTS, formatSnapshotDate, MALANG_BOUNDS } from './cameras.ts'

const valid = {
  id: 'cam-1',
  name: 'Jl. Contoh',
  address: 'Klojen, Kota Malang',
  latitude: '-7.97',
  longitude: '112.63',
  kecamatan_id: '2',
  status: '1',
}

describe('cleanCameras', () => {
  it('keeps a valid record and normalises its fields', () => {
    const { cameras, dropped } = cleanCameras([valid])
    expect(dropped).toEqual([])
    expect(cameras).toEqual([
      { id: 'cam-1', name: 'Jl. Contoh', address: 'Klojen, Kota Malang', lat: -7.97, lng: 112.63, districtId: 2 },
    ])
  })

  it('drops bad, missing and text coordinates', () => {
    const records = [
      { ...valid, id: 'a', latitude: '' },
      { ...valid, id: 'b', longitude: undefined },
      { ...valid, id: 'c', latitude: 'abc' },
      { ...valid, id: 'd', latitude: 'NaN' },
      { ...valid, id: 'e', longitude: '112.6abc' },
      { ...valid, id: 'f', latitude: null },
    ]
    const { cameras, dropped } = cleanCameras(records)
    expect(cameras).toEqual([])
    expect(dropped.map((d) => d.reason)).toEqual(Array(6).fill('invalid-coordinates'))
  })

  it('drops coordinates outside Kota Malang, including swapped and zero', () => {
    const { dropped } = cleanCameras([
      { ...valid, id: 'swap', latitude: '112.63', longitude: '-7.97' },
      { ...valid, id: 'zero', latitude: '0', longitude: '0' },
    ])
    expect(dropped.map((d) => d.reason)).toEqual(['outside-malang', 'outside-malang'])
  })

  it('accepts numeric coordinates and trims whitespace', () => {
    const { cameras } = cleanCameras([{ ...valid, latitude: -7.97, longitude: ' 112.63 ' }])
    expect(cameras[0]).toMatchObject({ lat: -7.97, lng: 112.63 })
  })

  it('drops non-objects, missing id/name, duplicates, inactive and unknown districts', () => {
    const { cameras, dropped } = cleanCameras([
      null,
      'x',
      { ...valid, id: '' },
      { ...valid, id: 'n', name: '  ' },
      valid,
      { ...valid },
      { ...valid, id: 'off', status: '0' },
      { ...valid, id: 'k', kecamatan_id: '9' },
    ])
    expect(cameras).toHaveLength(1)
    expect(dropped.map((d) => d.reason)).toEqual([
      'not-object',
      'not-object',
      'missing-id',
      'missing-name',
      'duplicate-id',
      'inactive',
      'unknown-district',
    ])
  })
})

describe('countByDistrict', () => {
  it('returns every district, including empty ones', () => {
    const { cameras } = cleanCameras([valid])
    expect(countByDistrict(cameras)).toEqual({ 1: 0, 2: 1, 3: 0, 4: 0, 5: 0 })
  })
})

describe('formatSnapshotDate', () => {
  it('formats in Bahasa Indonesia', () => {
    expect(formatSnapshotDate('2026-12-21')).toBe('21 Des 2026')
  })
})

describe('bundled snapshot (src/data/cameras.json)', () => {
  const { cameras } = snapshot

  it('is dated 2026-12-21 and credits Diskominfo', () => {
    expect(snapshot.snapshotDate).toBe('2026-12-21')
    expect(snapshot.source).toBe('Diskominfo Kota Malang')
  })

  it('matches a fresh clean of the raw snapshot', () => {
    expect(cameras).toEqual(cleanCameras(rawSnapshot).cameras)
  })

  it('has 249 cameras with unique ids', () => {
    expect(cameras).toHaveLength(249)
    expect(new Set(cameras.map((c) => c.id)).size).toBe(cameras.length)
  })

  it('has district counts that match the raw data and add up to the total', () => {
    const counts = countByDistrict(cameras)
    expect(counts).toEqual({ 1: 51, 2: 114, 3: 32, 4: 20, 5: 32 })
    expect(DISTRICTS.reduce((sum, d) => sum + counts[d.id], 0)).toBe(cameras.length)
  })

  it('keeps every camera inside Kota Malang', () => {
    const b = MALANG_BOUNDS
    for (const c of cameras) {
      expect(c.lat).toBeGreaterThanOrEqual(b.minLat)
      expect(c.lat).toBeLessThanOrEqual(b.maxLat)
      expect(c.lng).toBeGreaterThanOrEqual(b.minLng)
      expect(c.lng).toBeLessThanOrEqual(b.maxLng)
    }
  })

  it('contains no stream keys or official stream URLs', () => {
    const text = JSON.stringify(snapshot)
    expect(text).not.toMatch(/stream_id|m3u8|malangkota\.go\.id/)
  })
})
