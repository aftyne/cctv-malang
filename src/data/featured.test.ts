import { describe, expect, it } from 'vitest'
import { FEATURED_CAMERA_ID, SAMPLE_CLIP } from './featured.ts'
import { snapshot } from './index.ts'

// Lazy glob: only the file names are used, nothing from public/ is imported.
const PUBLIC_VIDEO = Object.keys(import.meta.glob('/public/video/*')).map((path) => path.replace('/public', ''))

describe('featured camera', () => {
  it('is in the snapshot', () => {
    expect(snapshot.cameras.some((c) => c.id === FEATURED_CAMERA_ID)).toBe(true)
  })

  it('has its clip and poster in public/', () => {
    expect(PUBLIC_VIDEO).toContain(SAMPLE_CLIP.src)
    expect(PUBLIC_VIDEO).toContain(SAMPLE_CLIP.poster)
  })
})
