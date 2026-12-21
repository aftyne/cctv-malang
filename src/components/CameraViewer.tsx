import { useEffect, useRef, type RefObject } from 'react'
import { districtName, type Camera } from '../lib/cameras.ts'
import SimulatedPlayer from './SimulatedPlayer.tsx'

const OFFICIAL_PORTAL = 'https://cctv.malangkota.go.id/sebaran-cctv'

interface Props {
  camera: Camera | null
  onClosed: () => void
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

export default function CameraViewer({ camera, onClosed }: Props) {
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
      className="viewer mx-0 mt-auto mb-0 max-h-[90dvh] w-full max-w-none overflow-y-auto rounded-t-2xl bg-white p-0 text-slate-900 shadow-xl backdrop:bg-slate-900/50 sm:m-auto sm:max-w-lg sm:rounded-2xl"
    >
      {camera && (
        <div className="flex flex-col gap-4 p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 id="viewer-title" className="text-lg font-bold leading-snug">
                {camera.name}
              </h1>
              <p className="mt-1 inline-block rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                Kec. {districtName(camera.districtId)}
              </p>
            </div>
            <form method="dialog">
              <button
                type="submit"
                autoFocus
                aria-label="Tutup"
                className="grid size-11 shrink-0 place-items-center rounded-full text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
              >
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </form>
          </div>

          <SimulatedPlayer cameraName={camera.name} />

          {camera.address && <p className="text-sm text-slate-700">{camera.address}</p>}

          <a
            href={OFFICIAL_PORTAL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            Buka di situs resmi
            <span className="sr-only"> (tab baru)</span>
          </a>
        </div>
      )}
    </dialog>
  )
}
