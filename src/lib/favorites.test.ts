import { describe, expect, it } from 'vitest'
import { parseFavorites, toggleFavorite } from './favorites.ts'

describe('parseFavorites', () => {
  it('reads a stored list of ids', () => {
    expect(parseFavorites('["a","b"]')).toEqual(['a', 'b'])
  })

  it('treats nothing stored as no favourites', () => {
    expect(parseFavorites(null)).toEqual([])
  })

  it.each(['not json', '{"a":1}', '"a"', '42', 'null'])('ignores a corrupt value: %s', (raw) => {
    expect(parseFavorites(raw)).toEqual([])
  })

  it('drops non-string, empty and duplicate entries', () => {
    expect(parseFavorites('["a",1,null,"","a","b"]')).toEqual(['a', 'b'])
  })
})

describe('toggleFavorite', () => {
  it('adds an id that is not starred', () => {
    expect(toggleFavorite(['a'], 'b')).toEqual(['a', 'b'])
  })

  it('removes an id that is starred', () => {
    expect(toggleFavorite(['a', 'b'], 'a')).toEqual(['b'])
  })

  it('round-trips through storage', () => {
    const once = toggleFavorite([], 'x')
    expect(parseFavorites(JSON.stringify(once))).toEqual(['x'])
    expect(toggleFavorite(parseFavorites(JSON.stringify(once)), 'x')).toEqual([])
  })
})
