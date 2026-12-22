import type { Toast } from '../lib/useToast.ts'

// Keep this mounted and empty when idle: screen readers only announce changes to a live region that already exists.
// The app renders one for the map and the viewer renders its own, because a modal dialog makes everything outside it inert.
export default function ToastRegion({ toast }: { toast: Toast | null }) {
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 top-3 z-[1100] flex justify-center px-4"
    >
      {toast && (
        <p
          key={toast.id}
          className="toast max-w-sm rounded-control bg-chrome-raised px-4 py-2.5 text-sm font-medium text-on-chrome shadow-float"
        >
          {toast.message}
        </p>
      )}
    </div>
  )
}
