import { describe, expect, it } from 'vitest'
import { initialTileState, tileReducer, type TileEvent } from './tileStatus.ts'

const run = (...events: TileEvent[]) => events.reduce(tileReducer, initialTileState)

describe('tileReducer', () => {
  it('starts loading', () => {
    expect(initialTileState.status).toBe('loading')
  })

  it('is ready as soon as one tile draws', () => {
    expect(run('tileload').status).toBe('ready')
  })

  it('stays ready when only some tiles fail', () => {
    expect(run('tileerror', 'tileload', 'tileerror', 'load').status).toBe('ready')
  })

  it('errors when every tile in view fails', () => {
    expect(run('tileerror', 'tileerror', 'load').status).toBe('error')
  })

  it('does not error before the view has finished loading', () => {
    expect(run('tileerror', 'tileerror').status).toBe('loading')
  })

  it('goes back to loading on retry, then recovers', () => {
    const errored = run('tileerror', 'load')
    const retried = tileReducer(errored, 'retry')
    expect(retried).toEqual(initialTileState)
    expect(tileReducer(retried, 'tileload').status).toBe('ready')
  })
})
