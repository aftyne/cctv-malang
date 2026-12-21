import { describe, expect, it } from 'vitest'
import { snapshot } from '../data/index.ts'
import { countByDistrict, DISTRICTS } from './cameras.ts'
import { buildSearchIndex, filterByDistrict, normalizeText, searchCameras } from './search.ts'

const index = buildSearchIndex(snapshot.cameras)
const names = (query: string) => searchCameras(index, query).map((c) => c.name)

describe('normalizeText', () => {
  it('lowercases, strips accents and turns punctuation into single spaces', () => {
    expect(normalizeText('  Jl .Tumenggung   Suryo, Kéc. BLIMBING ')).toBe('jl tumenggung suryo kec blimbing')
  })
})

describe('searchCameras', () => {
  it('finds "borobudur" in any capitalisation', () => {
    const expected = ['Jl. Borobudur Arah Barat', 'Jl. Borobudur Arah Timur']
    for (const q of ['borobudur', 'BOROBUDUR', 'BoRoBuDuR', '  borobudur  ']) {
      expect(names(q)).toEqual(expected)
    }
  })

  it('matches every word in any order, across name and address', () => {
    expect(names('barat borobudur')).toEqual(['Jl. Borobudur Arah Barat'])
    // "Borobudur" is in the name, "Sudimoro" only in the address.
    expect(names('borobudur sudimoro')).toEqual(['Jl. Borobudur Arah Timur'])
  })

  it('returns the same cameras as a plain case-insensitive name/address check for single words', () => {
    for (const q of ['borobudur', 'soekarno', 'ijen', 'arah', 'pasar', 'Sukun']) {
      const brute = snapshot.cameras.filter((c) => `${c.name} ${c.address}`.toLowerCase().includes(q.toLowerCase()))
      expect(searchCameras(index, q)).toEqual(brute)
    }
  })

  it('returns all cameras, in A-Z order, for an empty or punctuation-only query', () => {
    expect(searchCameras(index, '')).toEqual(snapshot.cameras)
    expect(searchCameras(index, '   ')).toEqual(snapshot.cameras)
    expect(searchCameras(index, '.,')).toEqual(snapshot.cameras)
  })

  it('returns nothing for a query with no match', () => {
    expect(searchCameras(index, 'zzzqqq')).toEqual([])
  })
})

describe('district chips', () => {
  it('show the snapshot count per district when there is no query', () => {
    expect(countByDistrict(searchCameras(index, ''))).toEqual({ 1: 51, 2: 114, 3: 32, 4: 20, 5: 32 })
  })

  it('count only the cameras that match the query, adding up to the result count', () => {
    const matches = searchCameras(index, 'borobudur')
    expect(countByDistrict(matches)).toEqual({ 1: 1, 2: 0, 3: 0, 4: 0, 5: 1 })
  })

  it('filter to exactly that district', () => {
    for (const d of DISTRICTS) {
      const inDistrict = filterByDistrict(snapshot.cameras, d.id)
      expect(inDistrict.every((c) => c.districtId === d.id)).toBe(true)
      expect(inDistrict).toHaveLength(countByDistrict(snapshot.cameras)[d.id])
    }
    expect(filterByDistrict(snapshot.cameras, null)).toBe(snapshot.cameras)
  })
})
