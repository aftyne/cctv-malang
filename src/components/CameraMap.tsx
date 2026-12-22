import * as L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { MarkerClusterGroup } from 'leaflet.markercluster'
import { useEffect, useImperativeHandle, useReducer, useRef, type Ref } from 'react'
import type { Camera } from '../lib/cameras.ts'
import type { LatLng } from '../lib/distance.ts'
import { initialTileState, tileReducer } from '../lib/tileStatus.ts'
import { DEFAULT_TILE_URL } from '../lib/tileUrl.ts'

// Swappable for testing the error state or moving to another tile provider.
const TILE_URL = import.meta.env.VITE_TILE_URL ?? DEFAULT_TILE_URL

const cameraSvg = (size: number) =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>`
const CAMERA_SVG = cameraSvg(18)
const CLUSTER_SVG = cameraSvg(14)

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`)
}

function cameraIcon(name: string): L.DivIcon {
  return L.divIcon({
    className: 'camera-marker',
    html: `${CAMERA_SVG}<span class="sr-only">Kamera ${escapeHtml(name)}</span>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  })
}

// A pill that widens with the digit count; anchored at its centre (Leaflet's default for a divIcon).
function clusterIcon(count: number): L.DivIcon {
  const width = 44 + String(count).length * 8
  return L.divIcon({
    className: 'camera-cluster',
    html: `${CLUSTER_SVG}<span>${count}</span>`,
    iconSize: [width, 36],
  })
}

// Not interactive and not focusable: the panel already says the list is measured from here.
const USER_ICON = L.divIcon({
  className: 'user-location',
  html: '<span class="sr-only">Lokasi Anda</span>',
  iconSize: [20, 20],
  iconAnchor: [10, 10],
})

// Close enough to see the street; markercluster still spreads cameras that share an intersection.
const FOCUS_ZOOM = 18

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export interface CameraMapHandle {
  /** Move to one camera and make sure its marker is shown, not hidden in a cluster. */
  flyTo: (camera: Camera) => void
  /** Fit the view to a set of cameras or other points. */
  fitTo: (points: readonly LatLng[]) => void
}

interface Props {
  cameras: readonly Camera[]
  /** The subset currently shown on the map (search and district filter applied). */
  visible: readonly Camera[]
  attribution: string
  /** The user's position while the nearest cameras are shown. */
  userLocation?: LatLng | null
  onSelect: (camera: Camera) => void
  ref?: Ref<CameraMapHandle>
}

export default function CameraMap({ cameras, visible, attribution, userLocation = null, onSelect, ref }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const tileLayerRef = useRef<L.TileLayer | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const groupRef = useRef<MarkerClusterGroup<L.Marker> | null>(null)
  const markersRef = useRef(new Map<string, L.Marker>())
  const pendingRevealRef = useRef<(() => void) | null>(null)
  const onSelectRef = useRef(onSelect)
  const visibleRef = useRef(visible)
  const [tiles, dispatch] = useReducer(tileReducer, initialTileState)

  useEffect(() => {
    onSelectRef.current = onSelect
  }, [onSelect])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const bounds = L.latLngBounds(cameras.map((c) => [c.lat, c.lng]))
    const map = L.map(container, {
      maxBounds: bounds.pad(1),
      minZoom: 11,
      maxZoom: 19,
      zoomControl: true,
    })
    map.attributionControl.setPrefix(false)

    const tileLayer = L.tileLayer(TILE_URL, {
      maxZoom: 19,
      attribution: `&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · ${attribution}`,
    })
    tileLayer.on('tileload', () => dispatch('tileload'))
    tileLayer.on('tileerror', () => dispatch('tileerror'))
    tileLayer.on('load', () => dispatch('load'))
    tileLayer.addTo(map)
    tileLayerRef.current = tileLayer

    const group = new MarkerClusterGroup({
      maxClusterRadius: 50,
      showCoverageOnHover: false,
      spiderfyOnMaxZoom: true,
      clusterLabel: (cluster) => `${cluster.getChildCount()} kamera, perbesar peta`,
      iconCreateFunction: (cluster) => clusterIcon(cluster.getChildCount()),
    })
    const markers = new Map<string, L.Marker>()
    for (const camera of cameras) {
      const marker = L.marker([camera.lat, camera.lng], { icon: cameraIcon(camera.name), keyboard: true })
      marker.on('click', () => onSelectRef.current(camera))
      // Leaflet 1.9 only maps Enter to popups, not clicks; markers are role="button", so handle Enter and Space.
      marker.on('keypress', (e) => {
        const key = (e as L.LeafletKeyboardEvent).originalEvent
        if (key.key !== 'Enter' && key.key !== ' ') return
        key.preventDefault()
        onSelectRef.current(camera)
      })
      markers.set(camera.id, marker)
    }
    group.addLayers(visibleRef.current.flatMap((c) => markers.get(c.id) ?? []))
    // markercluster 2.0 ships Leaflet 2 types; at runtime it is a valid Leaflet 1.9 layer.
    map.addLayer(group as unknown as L.Layer)
    map.fitBounds(bounds, { padding: [24, 24] })

    mapRef.current = map
    groupRef.current = group
    markersRef.current = markers

    // The bottom sheet grows and shrinks the map; Leaflet only tracks window resizes on its own.
    const resizeObserver = new ResizeObserver(() => map.invalidateSize())
    resizeObserver.observe(container)

    if (import.meta.env.DEV) Object.assign(window, { __pantau: { map, group } })

    return () => {
      resizeObserver.disconnect()
      map.remove()
      tileLayerRef.current = null
      mapRef.current = null
      groupRef.current = null
      pendingRevealRef.current = null
    }
  }, [cameras, attribution])

  // Swap the markers in the cluster group whenever the filter changes. addLayers never animates, so this stays fast.
  useEffect(() => {
    visibleRef.current = visible
    const group = groupRef.current
    if (!group) return
    const markers = markersRef.current
    group.clearLayers()
    group.addLayers(visible.flatMap((c) => markers.get(c.id) ?? []))
  }, [visible])

  const userLat = userLocation?.lat
  const userLng = userLocation?.lng
  useEffect(() => {
    const map = mapRef.current
    if (!map || userLat === undefined || userLng === undefined) return
    const marker = L.marker([userLat, userLng], { icon: USER_ICON, interactive: false, keyboard: false, zIndexOffset: 1000 })
    marker.addTo(map)
    return () => {
      marker.remove()
    }
  }, [userLat, userLng])

  useImperativeHandle(
    ref,
    () => ({
      flyTo(camera) {
        const map = mapRef.current
        const group = groupRef.current
        const marker = markersRef.current.get(camera.id)
        if (!map || !group || !marker) return

        if (pendingRevealRef.current) map.off('moveend', pendingRevealRef.current)
        const reveal = () => {
          pendingRevealRef.current = null
          if (group.hasLayer(marker)) group.zoomToShowLayer(marker)
        }
        pendingRevealRef.current = reveal
        map.once('moveend', reveal)

        const target = L.latLng(camera.lat, camera.lng)
        const zoom = Math.max(map.getZoom(), FOCUS_ZOOM)
        if (prefersReducedMotion()) map.setView(target, zoom, { animate: false })
        else map.flyTo(target, zoom, { duration: 0.8 })
      },
      fitTo(points) {
        const map = mapRef.current
        if (!map || points.length === 0) return
        const bounds = L.latLngBounds(points.map((p) => [p.lat, p.lng]))
        map.fitBounds(bounds, { padding: [32, 32], maxZoom: 17, animate: !prefersReducedMotion() })
      },
    }),
    [],
  )

  const retry = () => {
    dispatch('retry')
    tileLayerRef.current?.redraw()
  }

  return (
    <div className="absolute inset-0">
      <div ref={containerRef} className="h-full w-full bg-line" aria-label="Peta kamera" />

      {tiles.status === 'loading' && (
        <div className="pointer-events-none absolute inset-0 z-[400] animate-pulse bg-line/70" aria-hidden="true" />
      )}
      {tiles.status === 'loading' && (
        <p className="sr-only" role="status">
          Memuat peta…
        </p>
      )}

      {tiles.status === 'error' && (
        <div
          role="alert"
          className="absolute inset-x-3 bottom-12 z-[1000] mx-auto flex max-w-md items-center justify-between gap-3 rounded-control border border-danger-ink/20 bg-surface px-4 py-3 text-sm text-ink shadow-float"
        >
          <span>Peta gagal dimuat. Periksa koneksi.</span>
          <button
            type="button"
            onClick={retry}
            className="shrink-0 rounded-control bg-chrome-raised px-3 py-1.5 font-semibold text-on-chrome hover:bg-chrome-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            Coba lagi
          </button>
        </div>
      )}
    </div>
  )
}
