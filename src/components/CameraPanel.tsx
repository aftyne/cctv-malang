import { useId, useRef, useState } from 'react'
import { DISTRICTS, districtName, type Camera, type DistrictId } from '../lib/cameras.ts'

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
}

const FOCUS_RING = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900'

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
}: Props) {
  const [expanded, setExpanded] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const listId = useId()
  const inputId = useId()

  const changeQuery = (value: string) => {
    onQueryChange(value)
    if (value.trim() !== '') setExpanded(true)
  }

  const clearQuery = () => {
    onQueryChange('')
    inputRef.current?.focus()
  }

  const filtered = results.length !== total
  const where = district === null ? '' : ` di Kec. ${districtName(district)}`

  return (
    <aside
      aria-label="Cari dan daftar kamera"
      className="relative z-10 -mt-4 flex max-h-[60dvh] flex-col rounded-t-2xl bg-white shadow-[0_-2px_12px_rgb(15_23_42/0.15)] lg:mt-0 lg:max-h-none lg:w-96 lg:shrink-0 lg:rounded-none lg:border-r lg:border-slate-200 lg:shadow-none"
    >
      <div className="flex flex-col gap-2 border-b border-slate-200 px-4 pt-3 pb-2">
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
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-500"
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
            className="h-11 w-full rounded-lg border border-slate-300 bg-slate-50 pr-11 pl-10 text-base placeholder:text-slate-500 focus:border-slate-900 focus:bg-white focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {query !== '' && (
            <button
              type="button"
              onClick={clearQuery}
              aria-label="Hapus pencarian"
              className={`absolute top-1/2 right-1 grid size-9 -translate-y-1/2 place-items-center rounded-md text-slate-600 hover:bg-slate-200 ${FOCUS_RING}`}
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        <div
          role="group"
          aria-label="Saring per kecamatan"
          className="relative -mx-4 flex gap-2 overflow-x-auto px-4 py-0.5 [scrollbar-width:none] lg:flex-wrap"
        >
          {DISTRICTS.map((d) => {
            const pressed = district === d.id
            return (
              <button
                key={d.id}
                type="button"
                aria-pressed={pressed}
                onClick={() => onDistrictChange(pressed ? null : d.id)}
                className={`flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm font-medium ${FOCUS_RING} ${
                  pressed
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                }`}
              >
                {d.name}
                <span
                  className={`rounded-full px-1.5 text-xs tabular-nums ${pressed ? 'bg-white/20' : 'bg-slate-100 text-slate-700'}`}
                >
                  {counts[d.id]}
                  <span className="sr-only"> kamera</span>
                </span>
              </button>
            )
          })}
        </div>

        <div className="flex min-h-9 items-center justify-between gap-2">
          <p role="status" className="text-sm text-slate-700" data-testid="camera-total">
            {filtered ? (
              <>
                <strong className="font-semibold text-slate-900">{results.length}</strong> dari {total} kamera
              </>
            ) : (
              <>{total} kamera</>
            )}
          </p>
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={listId}
            onClick={() => setExpanded((v) => !v)}
            className={`flex h-9 items-center gap-1 rounded-md px-2 text-sm font-semibold text-slate-900 hover:bg-slate-100 lg:hidden ${FOCUS_RING}`}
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

      <div id={listId} className={`min-h-0 flex-1 overflow-y-auto overscroll-contain ${expanded ? 'block' : 'hidden'} lg:block`}>
        {results.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
            <p className="text-sm text-slate-700">
              {resultsQuery.trim() === ''
                ? `Tidak ada kamera${where}.`
                : `Tidak ada kamera untuk '${resultsQuery.trim()}'${where}.`}
            </p>
            {resultsQuery.trim() !== '' && (
              <button
                type="button"
                onClick={clearQuery}
                className={`rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 ${FOCUS_RING}`}
              >
                Hapus pencarian
              </button>
            )}
          </div>
        ) : (
          <ul aria-label="Daftar kamera" className="divide-y divide-slate-100">
            {results.map((camera) => (
              <li key={camera.id}>
                <button
                  type="button"
                  onClick={() => onSelect(camera)}
                  className="flex w-full flex-col gap-0.5 px-4 py-3 text-left hover:bg-slate-50 focus-visible:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-slate-900"
                >
                  <span className="text-sm font-semibold text-slate-900">{camera.name}</span>
                  <span className="line-clamp-1 text-xs text-slate-600">
                    Kec. {districtName(camera.districtId)}
                    {camera.address && ` · ${camera.address}`}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  )
}
