import { describe, expect, it } from 'vitest'
import { COMPARISON } from './comparison.ts'

describe('COMPARISON', () => {
  it('lists at least the 4 known issues, each with its fix', () => {
    expect(COMPARISON.length).toBeGreaterThanOrEqual(4)
    for (const item of COMPARISON) {
      expect(item.title.trim()).not.toBe('')
      expect(item.official.trim()).not.toBe('')
      expect(item.fix.trim()).not.toBe('')
    }
  })

  it('has unique ids, used for heading anchors', () => {
    expect(new Set(COMPARISON.map((c) => c.id)).size).toBe(COMPARISON.length)
  })
})
