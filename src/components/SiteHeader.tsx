import type { Route } from '../lib/router.ts'
import RouteLink from './RouteLink.tsx'

const NAV: { to: Route; label: string }[] = [
  { to: 'peta', label: 'Peta' },
  { to: 'perbandingan', label: 'Perbandingan' },
]

// Phones (down to 320px): the name and the links share a compact first row, the badge takes the second. One row from 640px.
export default function SiteHeader({ route }: { route: Route }) {
  return (
    <header className="z-20 bg-chrome text-on-chrome">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 px-3 py-1.5 sm:gap-x-3 sm:px-4 sm:py-2">
        <p className="text-base font-bold tracking-heading sm:text-lg">Pantau Malang</p>
        <span className="order-last rounded-full border border-accent px-2 py-0.5 text-tag leading-4 font-semibold text-accent sm:order-none sm:px-3 sm:py-1 sm:text-xs">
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
                    className={`flex h-8 items-center rounded-inner px-2 text-sm font-semibold sm:h-9 sm:px-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                      current ? 'bg-accent text-on-accent' : 'text-on-chrome-muted hover:bg-chrome-hover hover:text-on-chrome'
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
