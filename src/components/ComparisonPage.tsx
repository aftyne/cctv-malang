import { snapshot } from '../data/index.ts'
import { COMPARISON } from '../data/comparison.ts'
import { formatSnapshotDate } from '../lib/cameras.ts'
import RouteLink from './RouteLink.tsx'
import SiteHeader from './SiteHeader.tsx'

const FOCUS_RING = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900'

export default function ComparisonPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-slate-50 text-slate-900">
      <SiteHeader route="perbandingan" />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 lg:py-10">
        <h1
          id="page-title"
          tabIndex={-1}
          className="text-2xl leading-tight font-bold tracking-tight outline-none lg:text-3xl"
        >
          Situs resmi dan Pantau Malang
        </h1>
        <p className="mt-3 max-w-2xl text-base text-slate-700">
          Kendala di situs CCTV resmi Kota Malang (cctv.malangkota.go.id), dan cara konsep ini mengatasi masing-masing.
          Data kamera di sini salinan dari daftar resmi; videonya masih simulasi.
        </p>

        <ol className="mt-6 flex flex-col gap-4 lg:mt-8">
          {COMPARISON.map((item, i) => (
            <li key={item.id}>
              <article aria-labelledby={`issue-${item.id}`} className="rounded-xl border border-slate-200 bg-white">
                <h2
                  id={`issue-${item.id}`}
                  className="flex items-baseline gap-2 px-4 pt-4 text-lg leading-snug font-bold"
                >
                  <span aria-hidden="true" className="text-slate-500">
                    {i + 1}.
                  </span>
                  {item.title}
                </h2>
                <div className="grid gap-3 p-4 lg:grid-cols-2">
                  <section className="rounded-lg bg-red-50 p-3">
                    <h3 className="text-xs font-bold tracking-wide text-red-800 uppercase">Situs resmi</h3>
                    <p className="mt-1 text-sm text-slate-800">{item.official}</p>
                  </section>
                  <section className="rounded-lg bg-emerald-50 p-3">
                    <h3 className="text-xs font-bold tracking-wide text-emerald-800 uppercase">Pantau Malang</h3>
                    <p className="mt-1 text-sm text-slate-800">{item.fix}</p>
                  </section>
                </div>
              </article>
            </li>
          ))}
        </ol>

        <section
          aria-labelledby="next-step"
          className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-4 lg:mt-8"
        >
          <h2 id="next-step" className="text-lg font-bold">
            Belum bisa ditiru: siaran langsung
          </h2>
          <p className="mt-1 text-sm text-slate-800">
            Semua penampil di konsep ini berlabel “Mode Simulasi” dan tidak mengambil video dari server resmi. Dengan
            izin atau akses API dari Diskominfo Kota Malang, penampil simulasi bisa diganti siaran langsung.
          </p>
        </section>

        <RouteLink
          to="peta"
          className={`mt-6 inline-flex h-11 items-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-700 lg:mt-8 ${FOCUS_RING}`}
        >
          <svg
            viewBox="0 0 24 24"
            width="18"
            height="18"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
          Kembali ke peta
        </RouteLink>
      </main>

      <footer className="mx-auto w-full max-w-5xl px-4 pb-6">
        <p className="border-t border-slate-200 pt-4 text-xs text-slate-600">
          Data: {snapshot.source} · Data per {formatSnapshotDate(snapshot.snapshotDate)}
        </p>
      </footer>
    </div>
  )
}
