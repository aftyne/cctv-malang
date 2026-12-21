import { describe, expect, it } from 'vitest'
import { snapshot } from '../data/index.ts'
import { cameraShareUrl, readCameraParam, withCameraParam } from './deepLink.ts'

const ID = snapshot.cameras[0].id

describe('readCameraParam', () => {
  it('reads the camera id', () => {
    expect(readCameraParam(`?cam=${ID}`)).toBe(ID)
  })

  it('is null without a usable cam', () => {
    expect(readCameraParam('')).toBeNull()
    expect(readCameraParam('?cam=')).toBeNull()
    expect(readCameraParam('?cam=%20')).toBeNull()
    expect(readCameraParam('?foo=bar')).toBeNull()
  })

  it('returns unknown ids as they are, for the caller to reject', () => {
    expect(readCameraParam('?cam=invalid')).toBe('invalid')
  })
})

describe('withCameraParam', () => {
  it('sets and removes cam, keeping other parameters and the hash', () => {
    const withCam = withCameraParam('https://x.test/?a=1#h', ID)
    expect(withCam).toBe(`https://x.test/?a=1&cam=${ID}#h`)
    expect(withCameraParam(withCam, null)).toBe('https://x.test/?a=1#h')
  })

  it('replaces an existing cam', () => {
    expect(withCameraParam('https://x.test/?cam=old', 'new')).toBe('https://x.test/?cam=new')
  })
})

describe('cameraShareUrl', () => {
  it('links to the map page with the camera id', () => {
    const url = cameraShareUrl('https://pantau.test', ID)
    expect(url).toBe(`https://pantau.test/?cam=${ID}`)
    expect(readCameraParam(new URL(url).search)).toBe(ID)
  })
})
