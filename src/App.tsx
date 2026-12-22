import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import CameraMap, { type CameraMapHandle } from './components/CameraMap.tsx'
import CameraPanel, { type ListTab } from './components/CameraPanel.tsx'
import CameraViewer from './components/CameraViewer.tsx'
import ToastRegion from './components/ToastRegion.tsx'
import { snapshot } from './data/index.ts'
import { countByDistrict, formatSnapshotDate, type Camera, type DistrictId } from './lib/cameras.ts'
import { cameraShareUrl, readCameraParam, withCameraParam } from './lib/deepLink.ts'
import type { LatLng } from './lib/distance.ts'
import { useFavorites } from './lib/favorites.ts'
import { browserGeolocation, locateUser, nearestState, type NearestState } from './lib/nearest.ts'
import { buildSearchIndex, filterByDistrict, searchCameras } from './lib/search.ts'
import { browserShareEnv, shareOrCopy } from './lib/share.ts'
import { useDebouncedValue } from './lib/useDebouncedValue.ts'
import { useToast } from './lib/useToast.ts'

const ATTRIBUTION = `Data: ${snapshot.source} · Data per ${formatSnapshotDate(snapshot.snapshotDate)}`
const SEARCH_INDEX = buildSearchIndex(snapshot.cameras)
const SEARCH_DEBOUNCE_MS = 150
const CAMERA_BY_ID = new Map(snapshot.cameras.map((c) => [c.id, c]))

/** The camera id of a history entry pushed by openCamera, or null for any other entry. */
function viewerEntry(state: unknown): string | null {
  if (typeof state !== 'object' || state === null || !('viewer' in state)) return null
  return typeof state.viewer === 'string' ? state.viewer : null
}

interface StartLink {
  id: string
  camera: Camera | null
}

// The ?cam=<id> the page was opened with: a shared link, or a reload with the viewer open.
function readStartLink(): StartLink | null {
  const id = readCameraParam(location.search)
  return id === null ? null : { id, camera: CAMERA_BY_ID.get(id) ?? null }
}

export default function App() {
  const [startLink] = useState(readStartLink)
  const [selected, setSelected] = useState<Camera | null>(() => startLink?.camera ?? null)
  const [query, setQuery] = useState('')
  const [district, setDistrict] = useState<DistrictId | null>(null)
  const [tab, setTab] = useState<ListTab>('semua')
  const [nearest, setNearest] = useState<NearestState>({ status: 'idle' })
  const mapRef = useRef<CameraMapHandle>(null)
  const pendingFit = useRef<readonly LatLng[] | null>(null)
  const locateRequest = useRef(0)
  const deepLinkHandled = useRef(false)
  const favorites = useFavorites()
  const { toast, showToast } = useToast()

  // Stored ids of cameras no longer in the snapshot are ignored, not deleted.
  const favoriteIds = useMemo(() => new Set(favorites.ids.filter((id) => CAMERA_BY_ID.has(id))), [favorites.ids])

  // Typing waits 150 ms; clearing the box applies at once.
  const resultsQuery = useDebouncedValue(query, SEARCH_DEBOUNCE_MS, query.trim() === '')
  const searched = useMemo(() => searchCameras(SEARCH_INDEX, resultsQuery), [resultsQuery])
  // The Favorit tab narrows the same search and district filter to starred cameras; the map shows what the list shows.
  const matches = useMemo(
    () => (tab === 'favorit' ? searched.filter((c) => favoriteIds.has(c.id)) : searched),
    [searched, tab, favoriteIds],
  )
  const counts = useMemo(() => countByDistrict(matches), [matches])
  const filtered = useMemo(() => filterByDistrict(matches, district), [matches, district])
  const nearby = nearest.status === 'found' ? nearest.results : null
  // While the nearest cameras are listed, the map shows just those, like the list.
  const visible = useMemo(() => nearby?.map((n) => n.camera) ?? filtered, [nearby, filtered])

  // Stop showing nearest results (or waiting for them): a late answer from the browser is then ignored.
  const leaveNearest = () => {
    locateRequest.current++
    setNearest({ status: 'idle' })
  }

  const findNearest = async () => {
    const request = ++locateRequest.current
    setNearest({ status: 'locating' })
    const next = nearestState(snapshot.cameras, await locateUser(browserGeolocation()))
    if (request !== locateRequest.current) return
    setNearest(next)
    if (next.status !== 'found') return
    // The 5 closest of all cameras: clear what would otherwise contradict the list.
    setQuery('')
    setDistrict(null)
    setTab('semua')
    pendingFit.current = [next.origin, ...next.results.map((n) => n.camera)]
  }

  const closeNearest = () => {
    if (nearest.status === 'found') pendingFit.current = filtered
    leaveNearest()
  }

  // The open viewer owns one history entry with the camera's ?cam= address, so the browser Back button closes it
  // and the address bar always holds a link to what's on screen.
  const openCamera = useCallback((camera: Camera) => {
    history.pushState({ viewer: camera.id }, '', withCameraParam(location.href, camera.id))
    setSelected(camera)
  }, [])

  const selectFromList = useCallback(
    (camera: Camera) => {
      mapRef.current?.flyTo(camera)
      openCamera(camera)
    },
    [openCamera],
  )

  const changeQuery = (next: string) => {
    setQuery(next)
    if (nearest.status !== 'idle') leaveNearest()
  }

  const changeDistrict = (next: DistrictId | null) => {
    leaveNearest()
    setDistrict(next)
    // Fit to what the map will show; if the search leaves nothing there, fit to the whole district instead.
    const shown = filterByDistrict(matches, next)
    pendingFit.current = shown.length > 0 ? shown : filterByDistrict(snapshot.cameras, next)
  }

  const changeTab = (next: ListTab) => {
    leaveNearest()
    setTab(next)
    if (next === 'favorit') {
      const starred = filterByDistrict(snapshot.cameras.filter((c) => favoriteIds.has(c.id)), district)
      pendingFit.current = starred
    }
  }

  const toggleFavorite = useCallback(
    (camera: Camera) => {
      if (!favorites.toggle(camera.id)) showToast('Favorit gagal disimpan')
    },
    [favorites, showToast],
  )

  const shareCamera = useCallback(
    async (camera: Camera) => {
      const result = await shareOrCopy(
        { title: `${camera.name} · Pantau Malang`, text: `Kamera ${camera.name}`, url: cameraShareUrl(location.origin, camera.id) },
        browserShareEnv(),
      )
      if (result === 'copied') showToast('Tautan disalin')
      else if (result === 'failed') showToast('Tautan gagal disalin')
    },
    [showToast],
  )

  // Fit only after CameraMap has swapped in the new markers (child effects run first). Swapping them during the
  // zoom animation leaves markercluster blind to markers that start outside the old view.
  useEffect(() => {
    if (!pendingFit.current) return
    mapRef.current?.fitTo(pendingFit.current)
    pendingFit.current = null
  })

  // Runs however the dialog closed (X, Esc, backdrop, Android back gesture or browser Back).
  const handleClosed = useCallback(() => {
    setSelected(null)
    if (viewerEntry(history.state) !== null) history.back()
  }, [])

  useEffect(() => {
    const onPopState = (e: PopStateEvent) => {
      // Back closes the viewer; Forward reopens it.
      const id = viewerEntry(e.state)
      setSelected(id === null ? null : (CAMERA_BY_ID.get(id) ?? null))
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  // Opened from a ?cam= link: put a plain map entry underneath the viewer's entry, so Back from the shared camera
  // lands on the map instead of leaving the site. The ref keeps StrictMode's second run from doing it twice.
  useEffect(() => {
    if (deepLinkHandled.current) return
    deepLinkHandled.current = true
    if (startLink === null) {
      if (viewerEntry(history.state) !== null) history.replaceState(null, '') // stale entry, address already clean
      return
    }
    history.replaceState(null, '', withCameraParam(location.href, null))
    if (startLink.camera) {
      history.pushState({ viewer: startLink.id }, '', withCameraParam(location.href, startLink.id))
      mapRef.current?.flyTo(startLink.camera)
    } else {
      // Shown after mount, not as initial state: a live region only announces text added once it's on the page.
      showToast('Kamera tidak ditemukan')
    }
  }, [startLink, showToast])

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
          onQueryChange={changeQuery}
          district={district}
          onDistrictChange={changeDistrict}
          counts={counts}
          results={filtered}
          total={tab === 'favorit' ? favoriteIds.size : snapshot.cameras.length}
          onSelect={selectFromList}
          tab={tab}
          onTabChange={changeTab}
          favoriteIds={favoriteIds}
          favoritesAvailable={favorites.available}
          onToggleFavorite={toggleFavorite}
          nearest={nearest}
          onFindNearest={findNearest}
          onCloseNearest={closeNearest}
        />
        <div className="relative isolate min-h-0 flex-1">
          <CameraMap
            ref={mapRef}
            cameras={snapshot.cameras}
            visible={visible}
            attribution={ATTRIBUTION}
            userLocation={nearest.status === 'found' ? nearest.origin : null}
            onSelect={openCamera}
          />
        </div>
      </main>

      <ToastRegion toast={selected ? null : toast} />
      <CameraViewer
        camera={selected}
        onClosed={handleClosed}
        isFavorite={selected !== null && favoriteIds.has(selected.id)}
        onToggleFavorite={favorites.available ? toggleFavorite : undefined}
        onShare={shareCamera}
        toast={toast}
      />
    </div>
  )
}
