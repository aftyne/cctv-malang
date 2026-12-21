import { describe, expect, it, vi } from 'vitest'
import { shareOrCopy } from './share.ts'

const DATA = { title: 'Kamera', url: 'https://pantau.test/?cam=1' }

function domError(name: string): Error {
  const error = new Error(name)
  error.name = name
  return error
}

describe('shareOrCopy', () => {
  it('uses the Web Share API when there is one', async () => {
    const share = vi.fn().mockResolvedValue(undefined)
    const writeClipboard = vi.fn()
    expect(await shareOrCopy(DATA, { share, writeClipboard })).toBe('shared')
    expect(share).toHaveBeenCalledWith(DATA)
    expect(writeClipboard).not.toHaveBeenCalled()
  })

  it('does nothing more when the share sheet is dismissed', async () => {
    const writeClipboard = vi.fn()
    const share = vi.fn().mockRejectedValue(domError('AbortError'))
    expect(await shareOrCopy(DATA, { share, writeClipboard })).toBe('cancelled')
    expect(writeClipboard).not.toHaveBeenCalled()
  })

  it('copies the link without the Web Share API', async () => {
    const writeClipboard = vi.fn().mockResolvedValue(undefined)
    expect(await shareOrCopy(DATA, { writeClipboard })).toBe('copied')
    expect(writeClipboard).toHaveBeenCalledWith(DATA.url)
  })

  it('copies the link when sharing is refused', async () => {
    const share = vi.fn().mockRejectedValue(domError('NotAllowedError'))
    const writeClipboard = vi.fn().mockResolvedValue(undefined)
    expect(await shareOrCopy(DATA, { share, writeClipboard })).toBe('copied')
  })

  it('falls back to the legacy copy when the clipboard API fails or is missing', async () => {
    const legacyCopy = vi.fn().mockReturnValue(true)
    const writeClipboard = vi.fn().mockRejectedValue(domError('NotAllowedError'))
    expect(await shareOrCopy(DATA, { writeClipboard, legacyCopy })).toBe('copied')
    expect(await shareOrCopy(DATA, { legacyCopy })).toBe('copied')
    expect(legacyCopy).toHaveBeenCalledWith(DATA.url)
  })

  it('reports failure when nothing can copy', async () => {
    expect(await shareOrCopy(DATA, { legacyCopy: () => false })).toBe('failed')
    expect(await shareOrCopy(DATA, {})).toBe('failed')
  })
})
