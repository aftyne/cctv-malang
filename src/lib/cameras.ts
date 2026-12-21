export const DISTRICTS = [
  { id: 1, name: 'Blimbing' },
  { id: 2, name: 'Klojen' },
  { id: 3, name: 'Kedungkandang' },
  { id: 4, name: 'Sukun' },
  { id: 5, name: 'Lowokwaru' },
] as const

export type DistrictId = (typeof DISTRICTS)[number]['id']

export interface Camera {
  id: string
  name: string
  address: string
  lat: number
  lng: number
  districtId: DistrictId
}

export interface CameraSnapshot {
  snapshotDate: string
  source: string
  cameras: Camera[]
}

export type DropReason =
  | 'not-object'
  | 'missing-id'
  | 'duplicate-id'
  | 'missing-name'
  | 'inactive'
  | 'invalid-coordinates'
  | 'outside-malang'
  | 'unknown-district'

export interface DroppedRecord {
  index: number
  id?: string
  reason: DropReason
}

// Generous box around Kota Malang. Catches swapped, zeroed or mistyped coordinates.
export const MALANG_BOUNDS = { minLat: -8.1, maxLat: -7.85, minLng: 112.55, maxLng: 112.75 }

const NUMERIC = /^-?\d+(\.\d+)?$/

function parseCoordinate(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return NUMERIC.test(trimmed) ? Number(trimmed) : null
}

function nonEmptyString(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed === '' ? null : trimmed
}

function round6(n: number): number {
  return Math.round(n * 1e6) / 1e6
}

export function cleanCameras(raw: unknown[]): { cameras: Camera[]; dropped: DroppedRecord[] } {
  const cameras: Camera[] = []
  const dropped: DroppedRecord[] = []
  const seen = new Set<string>()

  raw.forEach((record, index) => {
    if (typeof record !== 'object' || record === null) {
      dropped.push({ index, reason: 'not-object' })
      return
    }
    const r = record as Record<string, unknown>
    const drop = (reason: DropReason, id?: string) => {
      dropped.push(id === undefined ? { index, reason } : { index, id, reason })
    }
    const id = nonEmptyString(r.id)
    if (!id) return drop('missing-id')
    if (seen.has(id)) return drop('duplicate-id', id)

    const name = nonEmptyString(r.name)
    if (!name) return drop('missing-name', id)
    if (r.status !== undefined && String(r.status) !== '1') {
      return drop('inactive', id)
    }

    const lat = parseCoordinate(r.latitude)
    const lng = parseCoordinate(r.longitude)
    if (lat === null || lng === null) return drop('invalid-coordinates', id)
    const b = MALANG_BOUNDS
    if (lat < b.minLat || lat > b.maxLat || lng < b.minLng || lng > b.maxLng) {
      return drop('outside-malang', id)
    }

    const districtId = Number(r.kecamatan_id)
    const district = DISTRICTS.find((d) => d.id === districtId)
    if (!district) return drop('unknown-district', id)

    seen.add(id)
    cameras.push({
      id,
      name,
      address: nonEmptyString(r.address) ?? '',
      lat: round6(lat),
      lng: round6(lng),
      districtId: district.id,
    })
  })

  cameras.sort((a, b) => a.name.localeCompare(b.name, 'id') || a.id.localeCompare(b.id))
  return { cameras, dropped }
}

export function districtName(id: DistrictId): string {
  return DISTRICTS.find((d) => d.id === id)?.name ?? ''
}

export function countByDistrict(cameras: readonly Camera[]): Record<DistrictId, number> {
  const counts = Object.fromEntries(DISTRICTS.map((d) => [d.id, 0])) as Record<DistrictId, number>
  for (const c of cameras) counts[c.districtId]++
  return counts
}

export function formatSnapshotDate(isoDate: string): string {
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(`${isoDate}T00:00:00Z`))
    .replace('.', '')
}
