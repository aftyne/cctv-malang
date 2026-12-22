# PRD: Pantau Malang (Unofficial Redesign Concept)

## Goal & Hard Constraints

Build a clickable, mobile-first prototype that shows how Malang's 249 public traffic cameras could be found and viewed far more easily than on `cctv.malangkota.go.id`. It is a pitch artifact for Diskominfo Kota Malang: a link we send with a short "before vs. after" comparison, asking for permission or API access to show live feeds.

Non-negotiable rules:
- **Stack:** React + TypeScript + Tailwind CSS + Vite + Leaflet (OpenStreetMap tiles). Static site on Vercel. No backend, no serverless functions.
- **No live calls to official servers.** Camera data is a bundled JSON snapshot. Video is a local sample clip or a placeholder. Nothing proxies, embeds or hotlinks `cctv.malangkota.go.id` streams.
- **Clearly unofficial.** A persistent "Konsep Tidak Resmi / Unofficial Redesign" badge, the credit "Data: Diskominfo Kota Malang", no Pemkot Malang logo, no official-looking name or domain.
- **Simulated video is labelled.** Every player shows a "Mode Simulasi" label, so a placeholder never looks like a broken stream.
- **Language:** Bahasa Indonesia only.
- **Layout:** designed for 360px phones first, and also good on desktop (≥1024px).
- **Interaction:** everything works by tap and keyboard. Nothing depends on hover.
- **Performance:** first load under 300 KB of JS (gzip), excluding map tiles and the sample clip. Lighthouse mobile Performance and Accessibility both ≥ 90.

## MVP Scope (v1)

- **Camera map:** Leaflet map of all cameras with marker clustering. Tapping a cluster zooms in or spreads the markers out, and a single tap on a camera opens it.
- **Search + district filter:** text search over camera name and address, plus a chip filter for the 5 districts (Blimbing, Klojen, Kedungkandang, Sukun, Lowokwaru).
- **List view:** a scrollable list of the cameras that match. It sits in a bottom sheet on phones and a side panel on desktop, and stays in sync with the map.
- **Camera viewer:** a sheet or modal with the camera name, address, district, the simulated player, a favourite toggle, a share button, and an "Buka di situs resmi" link to the official portal.
- **Simulated video:** one sample clip (MP4, ≤ 15 s, looped, muted, inline) for a single featured camera, Jl. Tugu Arah Selatan (Balaikota), which the list tags "Video contoh". The clip is a synthetic animation, not recorded footage, and its caption says so. Every other camera shows a styled placeholder still. Both carry the "Mode Simulasi" label.
- **Favourites:** star or unstar a camera, saved in `localStorage`, with a "Favorit" tab in the list. The tab narrows the same search and district filter to starred cameras, and the map shows what the list shows.
- **Nearest cameras:** a "Kamera terdekat" button that uses browser geolocation and shows the 5 closest cameras with their distance in km.
- **Share link:** each camera has a deep link (`/?cam=<id>`) that opens the viewer for that camera on load. Share uses the Web Share API, falling back to copying the link. While the viewer is open the address bar shows that camera's `?cam=<id>` link: Back closes the viewer and Forward reopens it. A shared link opens the viewer on top of a plain map entry, so Back lands on the map instead of leaving the site.
- **Before vs. after page:** `/perbandingan`, a static page listing the official site's issues next to how Pantau Malang solves each one.
- **Data snapshot:** `src/data/cameras.json`, made from the official camera list, with invalid coordinates removed when it's built.

## Out of Scope

- Live streaming, HLS playback, or any relay or proxy of official feeds
- Any backend, database, user accounts or login
- Multi-camera grid view, dark mode, English or other languages
- Push notifications, traffic alerts, incident reports
- Traffic analytics, congestion detection, AI or computer vision
- Admin panel, camera management, a script that re-fetches data automatically
- Polresta Malang Kota cameras or other non-Diskominfo sources
- PWA / offline mode, native apps
- Analytics or tracking scripts

## User Flows & UI States

### Flows
1. **Browse map:** open the site → the map is centred on Kota Malang with clusters → tap a cluster to zoom in or spread it out → tap a camera → the viewer opens.
2. **Search:** type in the search box → the list and map markers filter as you type (150 ms debounce) → tap a result → the map flies to the camera and the viewer opens.
3. **Filter by district:** tap a district chip → only that district shows and the map fits its bounds → tap again to clear.
4. **Nearest:** tap "Kamera terdekat" → the browser asks for location → the list shows the 5 closest with distances, and the map fits you plus those cameras.
5. **Favourite:** tap the star in the viewer or list → the star fills → the camera appears under the "Favorit" tab, and stays after a reload.
6. **Share:** tap "Bagikan" → the share sheet opens, or the link is copied with a "Tautan disalin" toast → a recipient who opens the link lands on that camera's viewer.
7. **Compare:** follow the header link "Perbandingan" → the before/after page loads → "Kembali ke peta" returns to the map.

### States
| View | Default | Loading | Empty | Error |
|---|---|---|---|---|
| Map | Clusters over all of Kota Malang | Grey tile skeleton until tiles load | n/a | Tile load failure: banner "Peta gagal dimuat. Periksa koneksi." with a retry button |
| List / search | All cameras A–Z | n/a (data is bundled) | "Tidak ada kamera untuk '<query>'" plus a "Hapus pencarian" button | n/a |
| Favourites tab | Starred cameras | n/a | "Belum ada favorit. Ketuk ★ di kamera mana pun." | `localStorage` unavailable: hide stars and show a one-line notice |
| Viewer | Player + details | Spinner over the clip's poster until it plays | n/a | Clip fails to load, or hasn't started within 12 s: switch to the placeholder still, which keeps the "Mode Simulasi" label. Autoplay blocked (e.g. iOS Low Power Mode): poster with a play button |
| Nearest | Button idle | "Mencari lokasi…" on the button | No camera within 10 km: "Tidak ada kamera dalam 10 km." | Permission denied: "Izin lokasi ditolak. Aktifkan lokasi di pengaturan browser." Timeout or no fix: "Lokasi tidak ditemukan. Pastikan lokasi perangkat aktif, lalu coba lagi." |
| Deep link | Viewer for `cam` | n/a | n/a | Unknown `cam`: open the map with the toast "Kamera tidak ditemukan" |

## Acceptance Criteria

**Branding & honesty**
- [ ] The "Konsep Tidak Resmi / Unofficial Redesign" badge is visible on every view at 360px and 1440px widths.
- [ ] "Data: Diskominfo Kota Malang" appears in the footer or map attribution.
- [ ] No Pemkot Malang logo or official seal is anywhere in the build.
- [ ] Every player state (clip, placeholder, loading, error) shows "Mode Simulasi".

**Network isolation**
- [ ] Network log after a full session contains zero requests to `*.malangkota.go.id`, except when the user taps "Buka di situs resmi".
- [ ] `npm run build` output contains no `.m3u8` URLs or `hls.js`.

**Map**
- [ ] All valid cameras from the snapshot render; the count shown in the UI matches the JSON.
- [ ] Tapping any cluster zooms in or spreads it out, and the console shows no errors (no `Invalid LatLng`).
- [ ] A single tap on a camera opens the viewer on touch screens and with a mouse.
- [ ] Each camera can be reached with the keyboard, and Enter opens the viewer.

**Search & filter**
- [ ] Searching "borobudur" (any capitalisation) returns cameras whose name or address contains it.
- [ ] Each district chip shows only that district's cameras and fits the map to them; the count per district matches the JSON.
- [ ] A query with no matches shows the empty state with a working "Hapus pencarian".

**Viewer**
- [ ] The featured camera plays the sample clip muted, looped and inline on iOS Safari and Android Chrome.
- [ ] Other cameras show the placeholder still with the camera name.
- [ ] The playing clip has a pause button. With `prefers-reduced-motion: reduce` it doesn't autoplay and shows a play button instead.
- [ ] The viewer closes with the X button, Esc, a tap on the backdrop, and the browser Back button.

**Favourites**
- [ ] A starred camera is still starred after a page reload.
- [ ] The Favorit tab lists exactly the starred cameras and shows the empty state when there are none.

**Nearest**
- [ ] With location allowed, it lists the 5 closest cameras sorted by distance, to 1 decimal km.
- [ ] Denying permission shows the error message, and the button can be tapped again.

**Share**
- [ ] `/?cam=<valid id>` opens that camera's viewer on first load.
- [ ] `/?cam=invalid` shows the map and the "Kamera tidak ditemukan" toast.
- [ ] Without the Web Share API, the link is copied and the toast confirms it.
- [ ] With the viewer open the address bar shows `/?cam=<id>`; Back closes the viewer and returns to `/`.

**Comparison page**
- [ ] `/perbandingan` loads directly (Vercel rewrite works) and lists at least the 4 known issues with the matching fixes.

**Quality**
- [ ] Lighthouse mobile: Performance ≥ 90, Accessibility ≥ 90.
- [ ] Gzipped JS bundle under 300 KB.
- [ ] `tsc --noEmit` and the production build pass with zero errors.

## Decisions & Open Questions

**Decisions**
- **Static snapshot over live API.** The official API needs a session cookie, and its streams block other websites (checked 2026-12-21). A bundled JSON keeps the prototype honest and independent of their servers.
- **Snapshot cleaned when it's built.** Records with missing, non-numeric or out-of-Malang coordinates, duplicate IDs or unknown districts are dropped and logged. The 2026-12-21 data had none (249 of 249 kept), so the official site's `Invalid LatLng (NaN, …)` crash comes from its own map code, not the data. Stream keys (`stream_id`) are stripped from the raw snapshot before it is saved.
- **Camera `id` (UUID) in share links, not `stream_id`.** The stream key isn't needed for anything in the mockup.
- **No hls.js in v1.** A plain `<video>` with an MP4 is enough for a simulation and keeps the bundle small. Live HLS is a v2 item if Diskominfo grants access.
- **Synthetic sample clip (2026-12-22).** Until Diskominfo approves showing a recorded feed, the clip is a drawn animation: coloured vehicles on a top-down road, with no faces, plates or government footage. It is 640×360, 12 s, H.264 Main, about 55 KB, and loops seamlessly. `scripts/make-sample-clip.sh` rebuilds it and its poster byte for byte. Using an approved recording later only means replacing `public/video/contoh-lalu-lintas.{mp4,jpg}`.
- **Featured camera: Jl. Tugu Arah Selatan (Balaikota)** (2026-12-22), a recognisable spot for the pitch. It is set in `src/data/featured.ts`.
- **Player accessibility.** A looping clip that starts by itself runs longer than 5 s, so it gets a pause button (WCAG 2.2.2). With `prefers-reduced-motion: reduce` it starts paused on its poster with a play button. If the browser blocks autoplay, the same play button appears instead of a frozen frame.
- **Nearest cameras** (2026-12-22). Straight-line (haversine) distance; the 5 closest within 10 km, so a spot near the edge can list fewer than 5. Finding them clears the search and district filter and switches to "Semua", since the list is the closest of all cameras; any search, chip or tab change returns to the normal list. The map shows only those cameras plus a "you are here" dot, fitted to all of them. A timeout gets its own message, not "Izin lokasi ditolak", because the user may well have allowed it. The app stops waiting after 20 s, because a dismissed or ignored permission prompt never calls back.
- **Toasts.** One at a time, shown for 3 s, in a live region. The viewer has its own region because an open modal dialog makes the rest of the page inert, so a toast outside it would be neither announced nor on top.
- **Routing:** two routes (`/`, `/perbandingan`) with a minimal router, plus a Vercel SPA rewrite.
- **Comparison page** (2026-12-22). The 4 issues: the map errors with `Invalid LatLng (NaN, …)` when a cluster is tapped; there is no search or district filter; camera details appear only on hover; a camera has no link of its own. Each sits next to the matching fix, and a closing note says live video still needs Diskominfo's permission. The text is in `src/data/comparison.ts`. The header links "Peta" and "Perbandingan" mark the current page; a switch in place moves focus to the page heading and updates the tab title.
- **Tile preconnect** (2026-12-22). The map page's largest paint is a map tile, so `index.html` preconnects to the tile server (taken from `VITE_TILE_URL`). Measured with Lighthouse 13.9.1, mobile: map page Performance 90–91, comparison page 99, Accessibility 100 on both.
- **Clustering:** `leaflet.markercluster`, set to spread markers out at the maximum zoom, with click handlers instead of hover popups.
- **State:** React state plus a small hook for `localStorage`. No global state library.
- **Pinned versions:** no `@latest` CDN imports. Everything is bundled from npm.

**Open questions**
- [TBD] Is it OK to use and show a recorded clip of a government feed in the pitch? Until Diskominfo replies, the synthetic clip is used (see Decisions).
- [TBD] If a recorded clip is allowed, who records it (length ≤ 15 s, no identifiable faces or plates in close-up)? The featured camera is decided: Jl. Tugu Arah Selatan (Balaikota).
- [TBD] Vercel project name and URL (e.g. `pantau-malang.vercel.app`): it must not imply official status.
- [TBD] How to refresh the snapshot: re-export by hand before sending the pitch, or freeze the 2026-12-21 data and state that date in the UI?
- [TBD] Should the comparison page include screenshots of the official site's bugs, or text only?
- [TBD] Only the `Invalid LatLng` crash is recorded as observed. Check the other 3 comparison issues (no search or filter, hover-only details, no per-camera link) on the official site before the pitch is sent.
- [TBD] Who at Diskominfo receives the pitch, and through which channel (email, the LAPOR! complaint portal, a contact on social media)?
