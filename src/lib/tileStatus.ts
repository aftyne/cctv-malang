export type TileStatus = 'loading' | 'ready' | 'error'

export interface TileState {
  status: TileStatus
  loaded: number
  failed: number
}

// tileload/tileerror: one tile finished. load: every tile in view finished. retry: user asked to reload.
export type TileEvent = 'tileload' | 'tileerror' | 'load' | 'retry'

export const initialTileState: TileState = { status: 'loading', loaded: 0, failed: 0 }

export function tileReducer(state: TileState, event: TileEvent): TileState {
  switch (event) {
    case 'tileload':
      return { ...state, loaded: state.loaded + 1, status: 'ready' }
    case 'tileerror':
      return { ...state, failed: state.failed + 1 }
    case 'load':
      // Only an error when nothing at all could be drawn; a few missing tiles still leave a usable map.
      if (state.loaded === 0 && state.failed > 0) return { ...state, status: 'error' }
      return state.loaded > 0 ? { ...state, status: 'ready' } : state
    case 'retry':
      return initialTileState
  }
}
