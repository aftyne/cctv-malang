import { snapshot } from '../data/index.ts'
import { COMPARISON } from '../data/comparison.ts'
import { formatSnapshotDate } from '../lib/cameras.ts'
import RouteLink from './RouteLink.tsx'
import SiteHeader from './SiteHeader.tsx'

const FOCUS_RING = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink'

export default function ComparisonPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-surface-subtle text-ink">
      <SiteHeader route="perbandingan" />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 lg:py-10">
        <h1
          id="page-title"
          tabIndex={-1}
          className="text-2xl leading-tight font-bold tracking-heading outline-none lg:text-3xl"
        >
          Situs resmi dan Pantau Malang
        </h1>
        <p className="mt-3 max-w-2xl text-base text-ink-muted">
          Kendala di situs CCTV resmi Kota Malang (cctv.malangkota.go.id), dan cara konsep ini mengatasi masing-masing.
          Data kamera di sini salinan dari daftar resmi; videonya masih simulasi.
        </p>

        <ol className="mt-6 flex flex-col gap-4 lg:mt-8">
          {COMPARISON.map((item, i) => (
            <li key={item.id}>
              <article aria-labelledby={`issue-${item.id}`} className="rounded-card border border-line bg-surface">
                <h2
                  id={`issue-${item.id}`}
                  className="flex items-start gap-3 px-4 pt-4 text-lg leading-snug font-bold tracking-heading"
                >
                  <span
                    aria-hidden="true"
                    className="grid size-7 shrink-0 place-items-center rounded-full bg-accent text-sm font-bold text-on-accent tabular-nums"
                  >
                    {i + 1}
                  </span>
                  {item.title}
                </h2>
                <div className="grid gap-3 p-4 lg:grid-cols-2">
                  <section className="rounded-control bg-danger-soft p-3">
                    <h3 className="text-xs font-bold tracking-label text-danger-ink uppercase">Situs resmi</h3>
                    <p className="mt-1 text-sm text-ink">{item.official}</p>
                  </section>
                  <section className="rounded-control bg-success-soft p-3">
                    <h3 className="text-xs font-bold tracking-label text-success-ink uppercase">Pantau Malang</h3>
                    <p className="mt-1 text-sm text-ink">{item.fix}</p>
                  </section>
                </div>
              </article>
            </li>
          ))}
        </ol>

        <section
          aria-labelledby="next-step"
          className="mt-6 rounded-card border border-accent-hover bg-accent-soft p-4 lg:mt-8"
        >
          <h2 id="next-step" className="text-lg font-bold tracking-heading">
            Belum bisa ditiru: siaran langsung
          </h2>
          <p className="mt-1 text-sm text-ink">
            Semua live CCTV di konsep ini berlabel “Mode Simulasi” dan tidak mengambil video dari server resmi. Dengan
            izin atau akses API dari Diskominfo Kota Malang, live CCTV simulasi bisa diganti siaran langsung.
          </p>
        </section>

        <RouteLink
          to="peta"
          className={`mt-6 inline-flex h-11 items-center gap-2 rounded-control bg-chrome-raised px-4 text-sm font-semibold text-on-chrome hover:bg-chrome-hover lg:mt-8 ${FOCUS_RING}`}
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
        <p className="border-t border-line pt-4 text-xs text-ink-subtle">
          Data: {snapshot.source} · Data per {formatSnapshotDate(snapshot.snapshotDate)}
        </p>
      </footer>
    </div>
  )
}
