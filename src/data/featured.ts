// The one camera that plays a sample clip; every other camera shows the placeholder still.
// Jl. Tugu Arah Selatan (Balaikota): a recognisable spot for the pitch demo.
export const FEATURED_CAMERA_ID = 'dc913517-0892-11f1-a5f4-bc2411b5911e'

// A synthetic animation (no recorded footage, faces or plates) until a real clip is approved.
// VITE_SAMPLE_CLIP_URL swaps the clip, e.g. to a missing file to test the fallback.
export const SAMPLE_CLIP = {
  src: import.meta.env.VITE_SAMPLE_CLIP_URL ?? '/video/contoh-lalu-lintas.mp4',
  poster: '/video/contoh-lalu-lintas.jpg',
}
