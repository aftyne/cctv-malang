import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import CameraMap, { type CameraMapHandle } from './components/CameraMap.tsx'
import CameraPanel from './components/CameraPanel.tsx'
import CameraViewer from './components/CameraViewer.tsx'
import { snapshot } from './data/index.ts'
import { countByDistrict, formatSnapshotDate, type Camera, type DistrictId } from './lib/cameras.ts'
import { buildSearchIndex, filterByDistrict, searchCameras } from './lib/search.ts'
import { useDebouncedValue } from './lib/useDebouncedValue.ts'

const ATTRIBUTION = `Data: ${snapshot.source} · Data per ${formatSnapshotDate(snapshot.snapshotDate)}`
const SEARCH_INDEX = buildSearchIndex(snapshot.cameras)
const SEARCH_DEBOUNCE_MS = 150

function isViewerEntry(state: unknown): boolean {
  return typeof state === 'object' && state !== null && 'viewer' in state
}

export default function App() {
  const [selected, setSelected] = useState<Camera | null>(null)
  const [query, setQuery] = useState('')
  const [district, setDistrict] = useState<DistrictId | null>(null)
  const mapRef = useRef<CameraMapHandle>(null)

  // Typing waits 150 ms; clearing the box applies at once.
  const resultsQuery = useDebouncedValue(query, SEARCH_DEBOUNCE_MS, query.trim() === '')
  const matches = useMemo(() => searchCameras(SEARCH_INDEX, resultsQuery), [resultsQuery])
  const counts = useMemo(() => countByDistrict(matches), [matches])
  const visible = useMemo(() => filterByDistrict(matches, district), [matches, district])

  // The open viewer owns one history entry, so the browser Back button closes it.
  const openCamera = useCallback((camera: Camera) => {
    history.pushState({ viewer: camera.id }, '')
    setSelected(camera)
  }, [])

  const selectFromList = useCallback(
    (camera: Camera) => {
      mapRef.current?.flyTo(camera)
      openCamera(camera)
    },
    [openCamera],
  )

  const changeDistrict = (next: DistrictId | null) => {
    setDistrict(next)
    // Fit to what the map will show; if the search leaves nothing there, fit to the whole district instead.
    const shown = filterByDistrict(matches, next)
    mapRef.current?.fitTo(shown.length > 0 ? shown : filterByDistrict(snapshot.cameras, next))
  }

  // Runs however the dialog closed (X, Esc, backdrop, Android back gesture or browser Back).
  const handleClosed = useCallback(() => {
    setSelected(null)
    if (isViewerEntry(history.state)) history.back()
  }, [])

  useEffect(() => {
    if (isViewerEntry(history.state)) history.replaceState(null, '') // stale entry after a reload
    const onPopState = () => setSelected(null)
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  return (
    <div className="flex h-dvh flex-col bg-slate-50 text-slate-900">
      <header className="z-20 border-b border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
          <p className="text-lg font-bold tracking-tight">Pantau Malang</p>
          <span className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900">
            Konsep Tidak Resmi / Unofficial Redesign
          </span>
        </div>
      </header>

      {/* Panel first in source order so keyboard users reach search before the map; shown below the map on phones. */}
      <main className="flex min-h-0 flex-1 flex-col-reverse lg:flex-row">
        <h1 className="sr-only">Peta kamera lalu lintas Kota Malang</h1>
        <CameraPanel
          query={query}
          resultsQuery={resultsQuery}
          onQueryChange={setQuery}
          district={district}
          onDistrictChange={changeDistrict}
          counts={counts}
          results={visible}
          total={snapshot.cameras.length}
          onSelect={selectFromList}
        />
        <div className="relative isolate min-h-0 flex-1">
          <CameraMap
            ref={mapRef}
            cameras={snapshot.cameras}
            visible={visible}
            attribution={ATTRIBUTION}
            onSelect={openCamera}
          />
        </div>
      </main>

      <CameraViewer camera={selected} onClosed={handleClosed} />
    </div>
  )
}
