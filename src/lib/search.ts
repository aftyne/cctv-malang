import type { Camera, DistrictId } from './cameras.ts'

// Lowercase, strip accents, and turn punctuation into spaces, so "Jl .Tumenggung" matches "jl. tumenggung".
export function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

export interface SearchEntry {
  camera: Camera
  text: string
}

export function buildSearchIndex(cameras: readonly Camera[]): SearchEntry[] {
  return cameras.map((camera) => ({ camera, text: normalizeText(`${camera.name} ${camera.address}`) }))
}

// Every word of the query must appear somewhere in the camera's name or address, in any order.
export function searchCameras(index: readonly SearchEntry[], query: string): Camera[] {
  const tokens = normalizeText(query).split(' ').filter(Boolean)
  if (tokens.length === 0) return index.map((e) => e.camera)
  return index.filter((e) => tokens.every((t) => e.text.includes(t))).map((e) => e.camera)
}

export function filterByDistrict(cameras: readonly Camera[], districtId: DistrictId | null): readonly Camera[] {
  return districtId === null ? cameras : cameras.filter((c) => c.districtId === districtId)
}
