// The official site's known issues, each next to how Pantau Malang handles it. Shown on /perbandingan.
// Claims about the official site must stay true: check each one there before the pitch goes out.
import { snapshot } from './index.ts'

const TOTAL = snapshot.cameras.length

export interface ComparisonItem {
  id: string
  title: string
  official: string
  fix: string
}

export const COMPARISON: readonly ComparisonItem[] = [
  {
    id: 'cluster',
    title: 'Peta error saat cluster diketuk',
    official: `Mengetuk cluster kamera membuat peta error dengan pesan “Invalid LatLng (NaN, …)”. Datanya sendiri valid: ke-${TOTAL} koordinat lolos pemeriksaan, jadi sumber error ada di kode peta.`,
    fix: 'Ketuk cluster untuk memperbesar peta, atau menyebarkan kamera yang berada di titik yang sama. Koordinat diperiksa saat data dibuat, sehingga peta tidak menerima titik yang rusak.',
  },
  {
    id: 'hover',
    title: 'Detail kamera hanya muncul saat kursor diarahkan',
    official:
      'Nama kamera dan aksinya muncul lewat hover. Layar sentuh tidak punya kursor, sehingga di ponsel kamera sulit dibuka.',
    fix: 'Satu ketukan pada kamera langsung membuka live CCTV. Semua kamera juga tersedia di daftar, dan bisa dijangkau dengan keyboard: Enter membuka live CCTV.',
  },
  {
    id: 'tautan',
    title: 'Kamera tidak punya tautan sendiri',
    official:
      'Alamat halaman tidak berubah saat kamera dibuka, jadi satu kamera tidak bisa dibagikan atau disimpan untuk dibuka lagi.',
    fix: 'Setiap kamera punya tautan sendiri. Tombol “Bagikan” membuka menu berbagi atau menyalin tautan, dan kamera berbintang tersimpan di tab “Favorit”.',
  },
]
