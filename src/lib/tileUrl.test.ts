import { describe, expect, it } from 'vitest'
import { DEFAULT_TILE_URL, tileOrigin } from './tileUrl.ts'

describe('tileOrigin', () => {
  it('finds the origin of the default tile server', () => {
    expect(tileOrigin(DEFAULT_TILE_URL)).toBe('https://tile.openstreetmap.org')
  })

  it('keeps a port', () => {
    expect(tileOrigin('http://localhost:8080/{z}/{x}/{y}.png')).toBe('http://localhost:8080')
  })

  it('is null for templated hosts, relative and invalid URLs', () => {
    expect(tileOrigin('https://{s}.tile.example.org/{z}/{x}/{y}.png')).toBeNull()
    expect(tileOrigin('/tiles/{z}/{x}/{y}.png')).toBeNull()
    expect(tileOrigin('not a url')).toBeNull()
  })
})
