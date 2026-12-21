export const CAMERA_PARAM = 'cam'

/** The camera id in a `?cam=<id>` query string, or null when there is none. */
export function readCameraParam(search: string): string | null {
  const id = new URLSearchParams(search).get(CAMERA_PARAM)?.trim()
  return id ? id : null
}

/** The same address with `cam` set to `id`, or removed when `id` is null. Other parameters and the hash are kept. */
export function withCameraParam(href: string, id: string | null): string {
  const url = new URL(href)
  if (id === null) url.searchParams.delete(CAMERA_PARAM)
  else url.searchParams.set(CAMERA_PARAM, id)
  return url.href
}

/** The link a recipient opens to land on this camera's viewer: always the map page, whatever page it's shared from. */
export function cameraShareUrl(origin: string, id: string): string {
  return withCameraParam(`${origin}/`, id)
}
