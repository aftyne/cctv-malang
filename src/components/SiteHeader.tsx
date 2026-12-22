import type { Route } from '../lib/router.ts'
import RouteLink from './RouteLink.tsx'

const NAV: { to: Route; label: string }[] = [
  { to: 'peta', label: 'Peta' },
  { to: 'perbandingan', label: 'Perbandingan' },
]

// Phones (down to 320px): the badge sits as a small line under the name, so the header stays one row beside the links.
// From 640px it becomes the full bilingual pill next to the name.
export default function SiteHeader({ route }: { route: Route }) {
  return (
    <header className="z-20 bg-chrome text-on-chrome">
      <div className="flex items-center gap-x-2 px-3 py-1.5 sm:gap-x-3 sm:px-4 sm:py-2">
        <div className="flex min-w-0 flex-col sm:flex-row sm:items-center sm:gap-3">
          <p className="text-base leading-5 font-bold whitespace-nowrap tracking-heading sm:text-lg">Pantau Malang</p>
          <span className="text-tag leading-3.5 font-semibold text-accent sm:rounded-full sm:border sm:border-accent sm:px-3 sm:py-1 sm:text-xs sm:leading-4">
            Konsep Tidak Resmi<span className="sr-only sm:not-sr-only"> / Unofficial Redesign</span>
          </span>
        </div>
        <nav aria-label="Navigasi utama" className="ml-auto shrink-0">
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
