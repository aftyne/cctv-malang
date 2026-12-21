import * as L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { MarkerClusterGroup } from 'leaflet.markercluster'
import { useEffect, useReducer, useRef } from 'react'
import type { Camera } from '../lib/cameras.ts'
import { initialTileState, tileReducer } from '../lib/tileStatus.ts'

// Swappable for testing the error state or moving to another tile provider.
const TILE_URL = import.meta.env.VITE_TILE_URL ?? 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'

const CAMERA_SVG =
  '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>'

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

function clusterIcon(count: number): L.DivIcon {
  const size = count < 10 ? 36 : count < 50 ? 44 : 52
  return L.divIcon({
    className: 'camera-cluster',
    html: `<span>${count}</span>`,
    iconSize: [size, size],
  })
}

interface Props {
  cameras: readonly Camera[]
  attribution: string
  onSelect: (camera: Camera) => void
}

export default function CameraMap({ cameras, attribution, onSelect }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const tileLayerRef = useRef<L.TileLayer | null>(null)
  const onSelectRef = useRef(onSelect)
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
      group.addLayer(marker)
    }
    // markercluster 2.0 ships Leaflet 2 types; at runtime it is a valid Leaflet 1.9 layer.
    map.addLayer(group as unknown as L.Layer)
    map.fitBounds(bounds, { padding: [24, 24] })

    if (import.meta.env.DEV) Object.assign(window, { __pantau: { map, group } })

    return () => {
      map.remove()
      tileLayerRef.current = null
    }
  }, [cameras, attribution])

  const retry = () => {
    dispatch('retry')
    tileLayerRef.current?.redraw()
  }

  return (
    <div className="absolute inset-0">
      <div ref={containerRef} className="h-full w-full bg-slate-200" aria-label="Peta kamera" />

      {tiles.status === 'loading' && (
        <div className="pointer-events-none absolute inset-0 z-[400] animate-pulse bg-slate-200/70" aria-hidden="true" />
      )}
      {tiles.status === 'loading' && (
        <p className="sr-only" role="status">
          Memuat peta…
        </p>
      )}

      {tiles.status === 'error' && (
        <div
          role="alert"
          className="absolute inset-x-3 bottom-12 z-[1000] mx-auto flex max-w-md items-center justify-between gap-3 rounded-lg border border-red-200 bg-white px-4 py-3 text-sm shadow-md"
        >
          <span>Peta gagal dimuat. Periksa koneksi.</span>
          <button
            type="button"
            onClick={retry}
            className="shrink-0 rounded-md bg-slate-900 px-3 py-1.5 font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            Coba lagi
          </button>
        </div>
      )}
    </div>
  )
}
