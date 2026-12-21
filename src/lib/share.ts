export type ShareResult = 'shared' | 'cancelled' | 'copied' | 'failed'

export interface ShareEnv {
  share?: (data: ShareData) => Promise<void>
  writeClipboard?: (text: string) => Promise<void>
  /** Last resort for browsers without the async Clipboard API (e.g. plain http on a LAN address). */
  legacyCopy?: (text: string) => boolean
}

// Native share sheet first; if there is none, or it refuses, copy the link instead.
export async function shareOrCopy(data: ShareData & { url: string }, env: ShareEnv): Promise<ShareResult> {
  if (env.share) {
    try {
      await env.share(data)
      return 'shared'
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return 'cancelled'
    }
  }
  if (env.writeClipboard) {
    try {
      await env.writeClipboard(data.url)
      return 'copied'
    } catch {
      // fall through to the legacy copy
    }
  }
  return env.legacyCopy?.(data.url) ? 'copied' : 'failed'
}

function legacyCopy(text: string): boolean {
  // Inside an open modal dialog everything else is inert, so the helper must live in the dialog to be selectable.
  const host = document.querySelector('dialog[open]') ?? document.body
  const field = document.createElement('textarea')
  field.value = text
  field.setAttribute('readonly', '')
  field.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none'
  host.append(field)
  const focused = document.activeElement
  field.select()
  try {
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    field.remove()
    if (focused instanceof HTMLElement) focused.focus()
  }
}

export function browserShareEnv(): ShareEnv {
  const canShare = typeof navigator.share === 'function'
  return {
    share: canShare ? (data) => navigator.share(data) : undefined,
    writeClipboard: navigator.clipboard ? (text) => navigator.clipboard.writeText(text) : undefined,
    legacyCopy,
  }
}
