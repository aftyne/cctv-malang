import { useEffect, useEffectEvent, useRef, useState } from 'react'

interface Clip {
  src: string
  poster: string
}

interface Props {
  cameraName: string
  /** Only the featured camera has one. Without it, or if it fails, the placeholder still is shown. */
  clip?: Clip
}

// If the clip hasn't started this long after asking it to, treat it as failed rather than spin forever.
const LOAD_TIMEOUT_MS = 12_000

const ICON = { viewBox: '0 0 24 24', fill: 'currentColor', 'aria-hidden': true } as const

// No real stream is loaded: live video needs Diskominfo's permission.
export default function SimulatedPlayer({ cameraName, clip }: Props) {
  const [failed, setFailed] = useState(false)
  const showClip = clip !== undefined && !failed

  return (
    <figure className="relative aspect-video overflow-hidden rounded-control bg-gradient-to-br from-chrome-hover to-chrome text-on-chrome-muted">
      {showClip ? (
        <SampleClip clip={clip} cameraName={cameraName} onFail={() => setFailed(true)} />
      ) : (
        <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
          <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M23 7l-7 5 7 5V7z" />
            <rect x="1" y="5" width="15" height="14" rx="2" />
          </svg>
          <p className="line-clamp-2 text-sm font-medium">{cameraName}</p>
        </div>
      )}
      <span className="absolute top-2 left-2 rounded-full bg-sim-soft px-2 py-0.5 text-xs font-bold tracking-label text-sim-ink uppercase">
        Mode Simulasi
      </span>
      <figcaption className="absolute inset-x-0 bottom-0 bg-black/60 px-3 py-1.5 text-xs">
        {showClip
          ? 'Animasi contoh, bukan rekaman kamera ini. Video langsung menunggu izin Diskominfo.'
          : 'Pratinjau simulasi. Video langsung menunggu izin Diskominfo.'}
      </figcaption>
    </figure>
  )
}

type ClipState = 'loading' | 'playing' | 'paused'

function SampleClip({ clip, cameraName, onFail }: { clip: Clip; cameraName: string; onFail: () => void }) {
  const ref = useRef<HTMLVideoElement>(null)
  const onFailRef = useRef(onFail)
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined)
  // Moving video that starts by itself is skipped for people who ask for reduced motion; they get the poster and a play button.
  const [state, setState] = useState<ClipState>(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'paused' : 'loading',
  )

  useEffect(() => {
    onFailRef.current = onFail
  }, [onFail])

  const stopTimer = () => clearTimeout(timerRef.current)

  const play = () => {
    const video = ref.current
    if (!video) return
    // iOS only autoplays inline when the element is muted before play() is called.
    video.muted = true
    video.defaultMuted = true
    setState('loading')
    stopTimer()
    timerRef.current = setTimeout(() => onFailRef.current(), LOAD_TIMEOUT_MS)
    video.play().catch((error: unknown) => {
      const name = error instanceof Error ? error.name : ''
      if (name === 'AbortError') return // paused or unmounted before it started
      stopTimer()
      if (name === 'NotAllowedError') setState('paused') // autoplay blocked (e.g. iOS Low Power Mode): wait for a tap
      else onFailRef.current()
    })
  }

  // Start once on mount (unless reduced motion asked for a paused start); later plays come from the buttons.
  const autoStart = useEffectEvent(() => {
    if (state === 'loading') play()
  })
  useEffect(() => {
    autoStart()
    return stopTimer
  }, [])

  return (
    <>
      <video
        ref={ref}
        src={clip.src}
        poster={clip.poster}
        muted
        loop
        playsInline
        preload={state === 'paused' ? 'metadata' : 'auto'}
        disablePictureInPicture
        disableRemotePlayback
        aria-label={`Animasi contoh untuk kamera ${cameraName}`}
        onPlaying={() => {
          stopTimer()
          setState('playing')
        }}
        onPause={() => setState((s) => (s === 'playing' ? 'paused' : s))}
        onError={() => {
          stopTimer()
          onFailRef.current()
        }}
        className="h-full w-full object-cover"
      />

      {state === 'loading' && (
        <div className="absolute inset-0 grid place-items-center bg-chrome/40">
          <span className="size-10 rounded-full border-4 border-white/30 border-t-white motion-safe:animate-spin" aria-hidden="true" />
          <span className="sr-only" role="status">
            Memuat video…
          </span>
        </div>
      )}

      {state === 'paused' && (
        <button
          type="button"
          onClick={play}
          aria-label="Putar video"
          className="absolute inset-0 m-auto grid size-16 place-items-center rounded-full bg-black/60 text-white hover:bg-black/75 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <svg {...ICON} width="32" height="32">
            <path d="M8 5v14l11-7z" />
          </svg>
        </button>
      )}

      {state === 'playing' && (
        <button
          type="button"
          onClick={() => ref.current?.pause()}
          aria-label="Jeda video"
          className="absolute top-1.5 right-1.5 grid size-11 place-items-center rounded-full bg-black/60 text-white hover:bg-black/75 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <svg {...ICON} width="22" height="22">
            <path d="M6 5h4v14H6zM14 5h4v14h-4z" />
          </svg>
        </button>
      )}
    </>
  )
}
