import { useEffect, useRef, type RefObject } from 'react'
import { FEATURED_CAMERA_ID, SAMPLE_CLIP } from '../data/featured.ts'
import { districtName, type Camera } from '../lib/cameras.ts'
import type { Toast } from '../lib/useToast.ts'
import SimulatedPlayer from './SimulatedPlayer.tsx'
import StarIcon from './StarIcon.tsx'
import ToastRegion from './ToastRegion.tsx'

const OFFICIAL_PORTAL = 'https://cctv.malangkota.go.id/sebaran-cctv'
const FOCUS_RING = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink'
const ACTION = 'inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-control border px-4 text-sm font-semibold'
const SECONDARY = 'border-line-strong bg-surface text-ink hover:bg-surface-subtle'
const SECONDARY_PRESSED = 'border-accent-hover bg-accent-soft text-on-accent'
const PRIMARY = 'border-chrome-raised bg-chrome-raised text-on-chrome hover:border-chrome-hover hover:bg-chrome-hover'

interface Props {
  camera: Camera | null
  onClosed: () => void
  isFavorite: boolean
  /** Undefined when favourites can't be saved: the star is hidden. */
  onToggleFavorite?: (camera: Camera) => void
  onShare: (camera: Camera) => void
  toast: Toast | null
}

// Light-dismiss fallback for browsers without <dialog closedby> (Safari).
// Uses the pointer position, and needs both press and release outside, so drags that end on the backdrop don't close it.
function useBackdropDismissFallback(ref: RefObject<HTMLDialogElement | null>) {
  useEffect(() => {
    const dialog = ref.current
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return
    const outside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect()
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
    }
    let pressedOutside = false
    const down = (e: PointerEvent) => (pressedOutside = outside(e))
    const up = (e: PointerEvent) => {
      if (pressedOutside && outside(e)) dialog.close()
    }
    dialog.addEventListener('pointerdown', down)
    dialog.addEventListener('pointerup', up)
    return () => {
      dialog.removeEventListener('pointerdown', down)
      dialog.removeEventListener('pointerup', up)
    }
  }, [ref])
}

export default function CameraViewer({ camera, onClosed, isFavorite, onToggleFavorite, onShare, toast }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  useBackdropDismissFallback(ref)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (camera && !dialog.open) dialog.showModal()
    if (!camera && dialog.open) dialog.close()
  }, [camera])

  return (
    <dialog
      ref={ref}
      {...({ closedby: 'any' } as object)}
      aria-labelledby="viewer-title"
      onClose={onClosed}
      className="viewer mx-0 mt-auto mb-0 max-h-[90dvh] w-full max-w-none overflow-y-auto rounded-t-card bg-surface p-0 text-ink shadow-xl backdrop:bg-chrome/50 sm:m-auto sm:max-w-lg sm:rounded-card"
    >
      {camera && (
        <div className="flex flex-col gap-4 p-4">
          <ToastRegion toast={toast} />

          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 id="viewer-title" className="text-lg leading-snug font-bold tracking-heading">
                {camera.name}
              </h1>
              <p className="mt-1 inline-block rounded-full bg-surface-muted px-2 py-0.5 text-xs font-medium text-ink-neutral">
                Kec. {districtName(camera.districtId)}
              </p>
            </div>
            <form method="dialog">
              <button
                type="submit"
                autoFocus
                aria-label="Tutup"
                className={`grid size-11 shrink-0 place-items-center rounded-full border border-line text-ink-muted hover:bg-surface-muted ${FOCUS_RING}`}
              >
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </form>
          </div>

          <SimulatedPlayer
            key={camera.id}
            cameraName={camera.name}
            clip={camera.id === FEATURED_CAMERA_ID ? SAMPLE_CLIP : undefined}
          />

          {camera.address && <p className="text-sm text-ink-muted">{camera.address}</p>}

          <div className="flex gap-2">
            {onToggleFavorite && (
              <button
                type="button"
                aria-pressed={isFavorite}
                onClick={() => onToggleFavorite(camera)}
                className={`${ACTION} ${FOCUS_RING} ${isFavorite ? SECONDARY_PRESSED : SECONDARY}`}
              >
                <StarIcon filled={isFavorite} />
                Favorit
              </button>
            )}
            <button type="button" onClick={() => onShare(camera)} className={`${ACTION} ${PRIMARY} ${FOCUS_RING}`}>
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="18" cy="5" r="3" />
                <circle cx="6" cy="12" r="3" />
                <circle cx="18" cy="19" r="3" />
                <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
              </svg>
              Bagikan
            </button>
          </div>

          <a
            href={OFFICIAL_PORTAL}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center justify-center rounded-control px-4 py-2.5 text-sm font-semibold text-ink-muted underline underline-offset-4 hover:bg-surface-subtle ${FOCUS_RING}`}
          >
            Buka di situs resmi
            <span className="sr-only"> (tab baru)</span>
          </a>
        </div>
      )}
    </dialog>
  )
}
