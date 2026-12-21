// Turns the frozen raw snapshot into src/data/cameras.json. Never calls the official API.
// Run: npm run data
import { readFileSync, writeFileSync } from 'node:fs'
import { cleanCameras, countByDistrict, DISTRICTS, type CameraSnapshot } from '../src/lib/cameras.ts'

const SNAPSHOT_DATE = '2026-12-21'
const RAW_PATH = new URL(`../data/raw/cameras-${SNAPSHOT_DATE}.json`, import.meta.url)
const OUT_PATH = new URL('../src/data/cameras.json', import.meta.url)

const raw: unknown = JSON.parse(readFileSync(RAW_PATH, 'utf8'))
if (!Array.isArray(raw)) throw new Error('Raw snapshot must be a JSON array of camera records')

const { cameras, dropped } = cleanCameras(raw)
if (cameras.length === 0) throw new Error('No valid cameras after cleaning')

const snapshot: CameraSnapshot = { snapshotDate: SNAPSHOT_DATE, source: 'Diskominfo Kota Malang', cameras }
writeFileSync(OUT_PATH, JSON.stringify(snapshot, null, 2) + '\n')

const counts = countByDistrict(cameras)
console.log(`Raw records: ${raw.length}`)
console.log(`Kept: ${cameras.length}  Dropped: ${dropped.length}`)
for (const d of dropped) console.log(`  dropped #${d.index} ${d.id ?? '(no id)'}: ${d.reason}`)
for (const d of DISTRICTS) console.log(`  ${d.name}: ${counts[d.id]}`)
