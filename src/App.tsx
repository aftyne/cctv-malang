import { snapshot } from './data/index.ts'
import { countByDistrict, DISTRICTS, formatSnapshotDate } from './lib/cameras.ts'

const counts = countByDistrict(snapshot.cameras)

export default function App() {
  return (
    <div className="flex min-h-dvh flex-col bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-3">
          <h1 className="text-lg font-bold tracking-tight">Pantau Malang</h1>
          <span className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900">
            Konsep Tidak Resmi / Unofficial Redesign
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
        <p className="text-sm text-slate-600">Kamera lalu lintas publik di Kota Malang</p>
        <p className="mt-1 text-4xl font-bold tabular-nums" data-testid="camera-total">
          {snapshot.cameras.length} <span className="text-base font-medium text-slate-600">kamera</span>
        </p>

        <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5" aria-label="Jumlah kamera per kecamatan">
          {DISTRICTS.map((d) => (
            <li key={d.id} className="rounded-lg border border-slate-200 bg-white p-3">
              <p className="text-sm text-slate-600">{d.name}</p>
              <p className="text-2xl font-semibold tabular-nums">{counts[d.id]}</p>
            </li>
          ))}
        </ul>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <p className="mx-auto max-w-5xl px-4 py-3 text-xs text-slate-600">
          Data: {snapshot.source} · Data per {formatSnapshotDate(snapshot.snapshotDate)}
        </p>
      </footer>
    </div>
  )
}
