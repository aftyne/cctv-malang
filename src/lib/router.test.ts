import { describe, expect, it } from 'vitest'
import { isPlainClick, routeFor } from './router.ts'

describe('routeFor', () => {
  it('finds the comparison page, with or without a trailing slash or capitals', () => {
    expect(routeFor('/perbandingan')).toBe('perbandingan')
    expect(routeFor('/perbandingan/')).toBe('perbandingan')
    expect(routeFor('/Perbandingan')).toBe('perbandingan')
  })

  it('shows the map for the root and anything unknown', () => {
    expect(routeFor('/')).toBe('peta')
    expect(routeFor('')).toBe('peta')
    expect(routeFor('/perbandingan/lain')).toBe('peta')
    expect(routeFor('/tidak-ada')).toBe('peta')
  })
})

describe('isPlainClick', () => {
  const click = { button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false, defaultPrevented: false }

  it('handles a plain left click in place', () => {
    expect(isPlainClick(click)).toBe(true)
  })

  it('leaves new-tab, new-window, middle and already-handled clicks to the browser', () => {
    expect(isPlainClick({ ...click, ctrlKey: true })).toBe(false)
    expect(isPlainClick({ ...click, metaKey: true })).toBe(false)
    expect(isPlainClick({ ...click, shiftKey: true })).toBe(false)
    expect(isPlainClick({ ...click, altKey: true })).toBe(false)
    expect(isPlainClick({ ...click, button: 1 })).toBe(false)
    expect(isPlainClick({ ...click, defaultPrevented: true })).toBe(false)
  })
})
