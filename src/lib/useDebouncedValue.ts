import { useEffect, useState } from 'react'

// Returns `value` once it has stopped changing for `delayMs`. With `immediate`, it returns `value` at once,
// so clearing a search updates the results without waiting and without a stale query reappearing later.
export function useDebouncedValue<T>(value: T, delayMs: number, immediate = false): T {
  const [debounced, setDebounced] = useState(value)
  if (immediate && !Object.is(debounced, value)) setDebounced(value)

  useEffect(() => {
    if (immediate) return
    const timer = setTimeout(() => setDebounced(value), delayMs)
    return () => clearTimeout(timer)
  }, [value, delayMs, immediate])

  return immediate ? value : debounced
}
