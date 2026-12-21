import { useCallback, useEffect, useState } from 'react'
import CameraMap from './components/CameraMap.tsx'
import CameraViewer from './components/CameraViewer.tsx'
import { snapshot } from './data/index.ts'
import { formatSnapshotDate, type Camera } from './lib/cameras.ts'

const ATTRIBUTION = `Data: ${snapshot.source} · Data per ${formatSnapshotDate(snapshot.snapshotDate)}`

function isViewerEntry(state: unknown): boolean {
  return typeof state === 'object' && state !== null && 'viewer' in state
}

export default function App() {
  const [selected, setSelected] = useState<Camera | null>(null)

  // The open viewer owns one history entry, so the browser Back button closes it.
  const openCamera = useCallback((camera: Camera) => {
    history.pushState({ viewer: camera.id }, '')
    setSelected(camera)
  }, [])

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
      <header className="z-10 border-b border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
          <p className="text-lg font-bold tracking-tight">Pantau Malang</p>
          <span className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900">
            Konsep Tidak Resmi / Unofficial Redesign
          </span>
        </div>
      </header>

      <main className="relative min-h-0 flex-1">
        <h1 className="sr-only">Peta kamera lalu lintas Kota Malang</h1>
        <CameraMap cameras={snapshot.cameras} attribution={ATTRIBUTION} onSelect={openCamera} />
        <p
          className="pointer-events-none absolute right-3 top-3 z-[500] rounded-full bg-white/95 px-3 py-1 text-xs font-semibold shadow"
          data-testid="camera-total"
        >
          {snapshot.cameras.length} kamera
        </p>
      </main>

      <CameraViewer camera={selected} onClosed={handleClosed} />
    </div>
  )
}
