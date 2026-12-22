import { useEffect, useRef } from 'react'
import App from './App.tsx'
import ComparisonPage from './components/ComparisonPage.tsx'
import { useRoute, type Route } from './lib/router.ts'

const TITLES: Record<Route, string> = {
  peta: 'Pantau Malang (Konsep Tidak Resmi)',
  perbandingan: 'Perbandingan · Pantau Malang (Konsep Tidak Resmi)',
}

export default function Root() {
  const route = useRoute()
  // The route last shown, not a first-render flag: StrictMode runs effects twice on mount.
  const shown = useRef(route)

  useEffect(() => {
    document.title = TITLES[route]
    if (shown.current === route) return
    shown.current = route
    // A page switch in place: start at the top and tell screen readers where they are, as a page load would.
    window.scrollTo(0, 0)
    document.getElementById('page-title')?.focus({ preventScroll: true })
  }, [route])

  return route === 'perbandingan' ? <ComparisonPage /> : <App />
}
