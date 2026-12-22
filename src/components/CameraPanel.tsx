import { useId, useRef, useState, type KeyboardEvent } from 'react'
import { FEATURED_CAMERA_ID } from '../data/featured.ts'
import { DISTRICTS, districtName, type Camera, type DistrictId } from '../lib/cameras.ts'
import { formatKm } from '../lib/distance.ts'
import { nearestFailureMessage, type NearestState } from '../lib/nearest.ts'
import StarIcon from './StarIcon.tsx'

export type ListTab = 'semua' | 'favorit'

interface Props {
  query: string
  /** The query the results were computed from (debounced), quoted in the empty state. */
  resultsQuery: string
  onQueryChange: (query: string) => void
  district: DistrictId | null
  onDistrictChange: (district: DistrictId | null) => void
  /** Cameras matching the query in each district: what each chip would show if tapped. */
  counts: Record<DistrictId, number>
  results: readonly Camera[]
  total: number
  onSelect: (camera: Camera) => void
  tab: ListTab
  onTabChange: (tab: ListTab) => void
  favoriteIds: ReadonlySet<string>
  /** False when localStorage is blocked: stars are hidden and the Favorit tab says why. */
  favoritesAvailable: boolean
  onToggleFavorite: (camera: Camera) => void
  /** While found, the list shows the nearest cameras with their distance instead of `results`. */
  nearest: NearestState
  onFindNearest: () => void
  /** Back to the normal list, or dismiss a failure message. */
  onCloseNearest: () => void
}

const TABS: { id: ListTab; label: string }[] = [
  { id: 'semua', label: 'Semua' },
  { id: 'favorit', label: 'Favorit' },
]

const FOCUS_RING = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink'

// Bottom sheet below 1024px (list collapsible), side panel from 1024px (list always shown).
export default function CameraPanel({
  query,
  resultsQuery,
  onQueryChange,
  district,
  onDistrictChange,
  counts,
  results,
  total,
  onSelect,
  tab,
  onTabChange,
  favoriteIds,
  favoritesAvailable,
  onToggleFavorite,
  nearest,
  onFindNearest,
  onCloseNearest,
}: Props) {
  const [expanded, setExpandedState] = useState(false)
  // True while the list is open only because the Favorit tab opened it: going back to Semua closes it again.
  const [openedByFavorites, setOpenedByFavorites] = useState(false)
  const setExpanded = (next: boolean) => {
    setExpandedState(next)
    setOpenedByFavorites(false)
  }
  const [shownNearest, setShownNearest] = useState(nearest)
  const inputRef = useRef<HTMLInputElement>(null)
  const nearestButtonRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const tabRefs = useRef(new Map<ListTab, HTMLButtonElement>())
  const listId = useId()
  const inputId = useId()
  const tabIdPrefix = useId()
  const onFavorites = tab === 'favorit'
  const locating = nearest.status === 'locating'
  const nearby = nearest.status === 'found' ? nearest.results : null

  // Open the list on phones when the nearest cameras arrive, so the distances are in view.
  if (nearest !== shownNearest) {
    setShownNearest(nearest)
    if (nearest.status === 'found') setExpanded(true)
  }

  // The control that was clicked disappears with the results or the message; keep focus on the button that brought them.
  const closeNearest = () => {
    onCloseNearest()
    nearestButtonRef.current?.focus()
  }

  const changeQuery = (value: string) => {
    onQueryChange(value)
    if (value.trim() !== '') setExpanded(true)
  }

  const clearQuery = () => {
    onQueryChange('')
    inputRef.current?.focus()
  }

  const selectTab = (next: ListTab) => {
    onTabChange(next)
    if (next === 'favorit') {
      if (!expanded) {
        setExpandedState(true)
        setOpenedByFavorites(true)
      }
    } else if (openedByFavorites) {
      setExpanded(false)
    }
  }

  // Tabs pattern: arrow keys move between tabs and select them.
  const onTabKeyDown = (e: KeyboardEvent) => {
    const index = TABS.findIndex((t) => t.id === tab)
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    const target = e.key === 'Home' ? 0 : e.key === 'End' ? TABS.length - 1 : step ? (index + step + TABS.length) % TABS.length : -1
    if (target < 0) return
    e.preventDefault()
    selectTab(TABS[target].id)
    tabRefs.current.get(TABS[target].id)?.focus()
  }

  const toggleFavorite = (camera: Camera, index: number) => {
    onToggleFavorite(camera)
    // On the Favorit tab unstarring removes the row; keep focus in the list instead of dropping it on <body>.
    if (!onFavorites || !favoriteIds.has(camera.id)) return
    requestAnimationFrame(() => {
      const stars = listRef.current?.querySelectorAll<HTMLButtonElement>('[data-star]') ?? []
      const next = stars[Math.min(index, stars.length - 1)] ?? tabRefs.current.get('favorit')
      next?.focus()
    })
  }

  const cameraRow = (camera: Camera, index: number, distanceKm?: number) => {
    const starred = favoriteIds.has(camera.id)
    return (
      <li
        key={camera.id}
        className="flex rounded-control border border-line bg-surface hover:border-line-strong hover:bg-surface-subtle has-[[data-card]:focus-visible]:outline-2 has-[[data-card]:focus-visible]:-outline-offset-2 has-[[data-card]:focus-visible]:outline-select"
      >
        <button
          type="button"
          data-card
          onClick={() => onSelect(camera)}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-l-control py-[11px] pl-3 text-left focus-visible:outline-none"
        >
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="text-sm font-semibold text-ink">
              {camera.name}
              {camera.id === FEATURED_CAMERA_ID && (
                <span className="ml-2 inline-block rounded-full bg-select-soft px-1.5 py-px align-[1px] text-tag font-semibold text-select-ink">
                  Video contoh
                </span>
              )}
            </span>
            <span className="line-clamp-1 text-xs text-ink-muted">
              Kec. {districtName(camera.districtId)}
              {camera.address && ` · ${camera.address}`}
            </span>
          </span>
          {distanceKm !== undefined && (
            <span className={`shrink-0 text-sm font-semibold text-ink tabular-nums ${favoritesAvailable ? '' : 'pr-3'}`}>
              <span className="sr-only">, jarak </span>
              {formatKm(distanceKm)}
            </span>
          )}
        </button>
        {favoritesAvailable && (
          <button
            type="button"
            data-star
            aria-pressed={starred}
            aria-label={`Favorit: ${camera.name}`}
            onClick={() => toggleFavorite(camera, index)}
            className="grid w-12 shrink-0 place-items-center rounded-r-control hover:bg-surface-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink"
          >
            <StarIcon filled={starred} />
          </button>
        )}
      </li>
    )
  }

  const unit = onFavorites ? 'favorit' : 'kamera'
  const filtered = results.length !== total
  const where = district === null ? '' : ` di Kec. ${districtName(district)}`
  const emptyMessage = !resultsQuery.trim()
    ? `Tidak ada ${unit}${where}.`
    : `Tidak ada ${unit} untuk '${resultsQuery.trim()}'${where}.`

  return (
    <aside
      aria-label="Cari dan daftar kamera"
      className="relative z-10 -mt-4 flex max-h-[60dvh] flex-col rounded-t-card bg-surface shadow-sheet lg:mt-0 lg:max-h-none lg:w-96 lg:shrink-0 lg:rounded-none lg:border-r lg:border-line lg:shadow-none"
    >
      <div className="flex flex-col gap-1.5 rounded-t-card border-b border-line bg-surface-subtle px-3 pt-2.5 pb-1 lg:rounded-none lg:gap-2 lg:px-4 lg:pt-3 lg:pb-2">
        <div
          role="tablist"
          aria-label="Daftar"
          className={`flex gap-1 rounded-control border border-line bg-surface p-px lg:p-1 ${expanded ? '' : 'max-lg:[@media(max-height:40rem)]:hidden'}`}
          onKeyDown={onTabKeyDown}
        >
          {TABS.map((t) => {
            const selected = tab === t.id
            return (
              <button
                key={t.id}
                ref={(el) => {
                  if (el) tabRefs.current.set(t.id, el)
                  else tabRefs.current.delete(t.id)
                }}
                id={`${tabIdPrefix}-${t.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={listId}
                tabIndex={selected ? 0 : -1}
                onClick={() => selectTab(t.id)}
                className={`flex h-8 flex-1 items-center justify-center gap-1.5 rounded-inner text-sm lg:h-9 ${FOCUS_RING} ${
                  selected ? 'bg-accent font-bold text-on-accent' : 'font-medium text-ink-muted hover:bg-surface-subtle'
                }`}
              >
                {t.id === 'favorit' && <StarIcon filled={selected && favoritesAvailable} size={16} />}
                {t.label}
                {t.id === 'favorit' && favoritesAvailable && favoriteIds.size > 0 && (
                  <span className={`rounded-full px-1.5 text-xs text-ink tabular-nums ${selected ? 'bg-surface' : 'bg-surface-muted'}`}>
                    {favoriteIds.size}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        <div role="search" className="relative">
          <label htmlFor={inputId} className="sr-only">
            Cari kamera
          </label>
          <svg
            viewBox="0 0 24 24"
            width="18"
            height="18"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-subtle"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            ref={inputRef}
            id={inputId}
            type="search"
            value={query}
            onChange={(e) => changeQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && query !== '') {
                e.preventDefault()
                onQueryChange('')
              }
            }}
            placeholder="Cari nama jalan atau lokasi"
            autoComplete="off"
            enterKeyHint="search"
            className="h-10 w-full rounded-control border border-line-strong bg-surface pr-11 pl-10 text-base lg:h-11 placeholder:text-ink-subtle focus:border-select focus:ring-3 focus:ring-select/25 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {query !== '' && (
            <button
              type="button"
              onClick={clearQuery}
              aria-label="Hapus pencarian"
              className={`absolute top-1/2 right-1 grid size-9 -translate-y-1/2 place-items-center rounded-inner text-ink-muted hover:bg-surface-muted ${FOCUS_RING}`}
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {/* Phones: one row that scrolls sideways. Desktop: the button on its own line, chips wrapping below. */}
        <div className="relative -mx-3 flex gap-2 overflow-x-auto px-3 py-0.5 [scrollbar-width:none] lg:-mx-4 lg:flex-col lg:overflow-visible lg:px-4 [&::-webkit-scrollbar]:hidden">
          <button
            ref={nearestButtonRef}
            type="button"
            aria-disabled={locating}
            onClick={() => {
              if (!locating) onFindNearest()
            }}
            className={`flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-full border px-3 text-sm font-semibold lg:h-9 lg:w-full ${FOCUS_RING} ${
              nearby ? 'border-select bg-select-soft text-select-ink' : 'border-line-strong bg-surface text-ink hover:bg-surface-subtle'
            } ${locating ? 'cursor-progress' : ''}`}
          >
            {locating ? (
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true" className="text-select-ink motion-safe:animate-spin">
                <path d="M21 12a9 9 0 1 1-9-9" strokeLinecap="round" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="text-select-ink">
                <circle cx="12" cy="12" r="7" />
                <circle cx="12" cy="12" r="2.5" fill="currentColor" />
                <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
              </svg>
            )}
            {locating ? 'Mencari lokasi…' : 'Kamera terdekat'}
          </button>
          <span aria-hidden="true" className="w-px shrink-0 bg-line lg:hidden" />
          <div role="group" aria-label="Saring per kecamatan" className="flex gap-2 lg:flex-wrap">
            {DISTRICTS.map((d) => {
              const pressed = district === d.id
              return (
                <button
                  key={d.id}
                  type="button"
                  aria-pressed={pressed}
                  onClick={() => onDistrictChange(pressed ? null : d.id)}
                  className={`flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm font-medium lg:h-9 ${FOCUS_RING} ${
                    pressed
                      ? 'border-accent-hover bg-accent text-on-accent'
                      : 'border-line-strong bg-surface text-ink hover:bg-surface-subtle'
                  }`}
                >
                  {d.name}
                  <span
                    className={`rounded-full px-1.5 text-xs tabular-nums ${pressed ? 'bg-ink text-surface' : 'bg-surface-muted text-ink-muted'}`}
                  >
                    {counts[d.id]}
                    <span className="sr-only"> kamera</span>
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {nearest.status === 'failed' && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-control border border-warn-ink/20 bg-warn-soft py-1 pr-1 pl-3 text-sm text-warn-ink"
          >
            <p className="flex-1 py-1.5">{nearestFailureMessage(nearest.reason)}</p>
            <button
              type="button"
              onClick={closeNearest}
              aria-label="Tutup pesan"
              className={`grid size-8 shrink-0 place-items-center rounded-inner hover:bg-warn-ink/10 ${FOCUS_RING}`}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
        )}

        <div className="flex min-h-8 items-center justify-between gap-2 lg:min-h-9">
          <p role="status" className="text-sm text-ink-muted tabular-nums" data-testid="camera-total">
            {nearby ? (
              <>
                <strong className="font-semibold text-ink">{nearby.length}</strong> kamera terdekat
              </>
            ) : filtered ? (
              <>
                <strong className="font-semibold text-ink">{results.length}</strong> dari {total} {unit}
              </>
            ) : (
              <>
                {total} {unit}
              </>
            )}
          </p>
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={listId}
            onClick={() => setExpanded(!expanded)}
            className={`flex h-8 items-center gap-1 rounded-inner px-2 text-sm font-semibold text-ink hover:bg-surface-muted lg:hidden ${FOCUS_RING}`}
          >
            {expanded ? 'Sembunyikan daftar' : 'Lihat daftar'}
            <svg
              viewBox="0 0 24 24"
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
              className={expanded ? 'rotate-180' : ''}
            >
              <path d="m6 15 6-6 6 6" />
            </svg>
          </button>
        </div>
      </div>

      <div
        ref={listRef}
        id={listId}
        role="tabpanel"
        aria-labelledby={`${tabIdPrefix}-${tab}`}
        className={`relative min-h-0 flex-1 overflow-y-auto overscroll-contain ${expanded ? 'block' : 'hidden'} lg:block`}
      >
        {nearby ? (
          <>
            <div className="flex items-center justify-between gap-2 border-b border-line bg-select-soft py-1 pr-2 pl-4">
              <p className="text-xs text-ink-muted">Jarak garis lurus dari lokasi Anda</p>
              <button
                type="button"
                onClick={closeNearest}
                className={`h-9 shrink-0 rounded-inner px-2 text-sm font-semibold text-select-ink hover:bg-surface ${FOCUS_RING}`}
              >
                Tampilkan semua
              </button>
            </div>
            <ul aria-label="Kamera terdekat" className="flex flex-col gap-2 p-3">
              {nearby.map((n, index) => cameraRow(n.camera, index, n.distanceKm))}
            </ul>
          </>
        ) : onFavorites && !favoritesAvailable ? (
          <p className="px-6 py-10 text-center text-sm text-ink-muted">
            Favorit tidak tersedia: browser ini memblokir penyimpanan lokal.
          </p>
        ) : onFavorites && favoriteIds.size === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-ink-muted">Belum ada favorit. Ketuk ★ di kamera mana pun.</p>
        ) : results.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
            <p className="text-sm text-ink-muted">{emptyMessage}</p>
            {resultsQuery.trim() !== '' && (
              <button
                type="button"
                onClick={clearQuery}
                className={`rounded-control bg-chrome-raised px-4 py-2.5 text-sm font-semibold text-on-chrome hover:bg-chrome-hover ${FOCUS_RING}`}
              >
                Hapus pencarian
              </button>
            )}
          </div>
        ) : (
          <ul aria-label={onFavorites ? 'Daftar kamera favorit' : 'Daftar kamera'} className="flex flex-col gap-2 p-3">
            {results.map((camera, index) => cameraRow(camera, index))}
          </ul>
        )}
      </div>
    </aside>
  )
}
