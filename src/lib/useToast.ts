import { useCallback, useEffect, useState } from 'react'

export interface Toast {
  id: number
  message: string
}

const TOAST_MS = 3000

// One toast at a time; a new one replaces the current one and restarts the timer.
export function useToast() {
  const [toast, setToast] = useState<Toast | null>(null)

  const showToast = useCallback((message: string) => {
    setToast((prev) => ({ id: (prev?.id ?? 0) + 1, message }))
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), TOAST_MS)
    return () => clearTimeout(timer)
  }, [toast])

  return { toast, showToast }
}
