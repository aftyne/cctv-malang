import type { Route } from '../lib/router.ts'
import RouteLink from './RouteLink.tsx'

const NAV: { to: Route; label: string }[] = [
  { to: 'peta', label: 'Peta' },
  { to: 'perbandingan', label: 'Perbandingan' },
]

// At 360px the name and the links share the first row and the badge takes the second; one row from 640px.
export default function SiteHeader({ route }: { route: Route }) {
  return (
    <header className="z-20 border-b border-slate-200 bg-white">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-2">
        <p className="text-lg font-bold tracking-tight">Pantau Malang</p>
        <span className="order-last rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900 sm:order-none">
          Konsep Tidak Resmi / Unofficial Redesign
        </span>
        <nav aria-label="Navigasi utama" className="ml-auto">
          <ul className="flex gap-1">
            {NAV.map(({ to, label }) => {
              const current = to === route
              return (
                <li key={to}>
                  <RouteLink
                    to={to}
                    aria-current={current ? 'page' : undefined}
                    className={`flex h-10 items-center rounded-md px-2.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 ${
                      current ? 'bg-slate-900 text-white' : 'text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    {label}
                  </RouteLink>
                </li>
              )
            })}
          </ul>
        </nav>
      </div>
    </header>
  )
}
