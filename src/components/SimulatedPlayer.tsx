interface Props {
  cameraName: string
}

// Placeholder still. No real stream is loaded: live video needs Diskominfo's permission.
export default function SimulatedPlayer({ cameraName }: Props) {
  return (
    <figure className="relative aspect-video overflow-hidden rounded-lg bg-gradient-to-br from-slate-700 to-slate-900 text-slate-200">
      <span className="absolute left-2 top-2 rounded bg-amber-400 px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-amber-950">
        Mode Simulasi
      </span>
      <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
        <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path d="M23 7l-7 5 7 5V7z" />
          <rect x="1" y="5" width="15" height="14" rx="2" />
        </svg>
        <p className="line-clamp-2 text-sm font-medium">{cameraName}</p>
      </div>
      <figcaption className="absolute inset-x-0 bottom-0 bg-black/50 px-3 py-1.5 text-xs">
        Pratinjau simulasi. Video langsung menunggu izin Diskominfo.
      </figcaption>
    </figure>
  )
}
