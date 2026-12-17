// Orchestration map data (E41 / E59 / E35). North-American prospect cities for the outreach map.
// Everything is fictional demo data; the live build feeds cities + live counts from the orchestration spine.

export const BUSINESS = { start: 8 * 60, end: 18 * 60 } // 08:00–18:00 local
export const SIM_RATE = 150 // simulated minutes per real second (full UTC day sweeps in ~9.6s)
export const SIM_START = 900 // 15:00 UTC — mid-morning across the US book

export type CityId = string
export type City = { id: CityId; name: string; lat: number; lon: number; utc: number; prospects: number }

export const CITY: City[] = [
  { id: 'rdu', name: 'Raleigh', lat: 35.78, lon: -78.64, utc: -5, prospects: 184 },
  { id: 'clt', name: 'Charlotte', lat: 35.23, lon: -80.84, utc: -5, prospects: 210 },
  { id: 'avl', name: 'Asheville', lat: 35.6, lon: -82.55, utc: -5, prospects: 96 },
  { id: 'gso', name: 'Greensboro', lat: 36.07, lon: -79.79, utc: -5, prospects: 74 },
  { id: 'ilm', name: 'Wilmington', lat: 34.21, lon: -77.89, utc: -5, prospects: 58 },
  { id: 'dc', name: 'Washington', lat: 38.9, lon: -77.04, utc: -5, prospects: 142 },
  { id: 'nyc', name: 'New York', lat: 40.71, lon: -74.01, utc: -5, prospects: 168 },
  { id: 'atl', name: 'Atlanta', lat: 33.75, lon: -84.39, utc: -5, prospects: 120 },
  { id: 'mia', name: 'Miami', lat: 25.76, lon: -80.19, utc: -5, prospects: 88 },
  { id: 'chi', name: 'Chicago', lat: 41.88, lon: -87.63, utc: -6, prospects: 104 },
  { id: 'nsh', name: 'Nashville', lat: 36.16, lon: -86.78, utc: -6, prospects: 72 },
  { id: 'dal', name: 'Dallas', lat: 32.78, lon: -96.8, utc: -6, prospects: 110 },
  { id: 'hou', name: 'Houston', lat: 29.76, lon: -95.37, utc: -6, prospects: 90 },
  { id: 'den', name: 'Denver', lat: 39.74, lon: -104.99, utc: -7, prospects: 66 },
  { id: 'phx', name: 'Phoenix', lat: 33.45, lon: -112.07, utc: -7, prospects: 58 },
  { id: 'la', name: 'Los Angeles', lat: 34.05, lon: -118.24, utc: -8, prospects: 124 },
  { id: 'sf', name: 'San Francisco', lat: 37.77, lon: -122.42, utc: -8, prospects: 96 },
]

export const CITY_BY_ID = Object.fromEntries(CITY.map((c) => [c.id, c])) as Record<CityId, City>

export type CityLive = { sent: number; opened: number; replied: number }
export type CityStats = City & CityLive & { inWindow: boolean; local: number }

const localMinutes = (utc: number, utcMin: number) => (((utcMin + utc * 60) % 1440) + 1440) % 1440

/** Baseline per-city live counts (seeded, deterministic) so the map never looks empty. */
export const CITY_LIVE: Partial<Record<CityId, CityLive>> = Object.fromEntries(
  CITY.map((c, i) => {
    const sent = 40 + ((i * 37) % 90)
    const opened = Math.round(sent * (0.42 + ((i * 13) % 20) / 100))
    const replied = Math.round(opened * (0.22 + ((i * 7) % 16) / 100))
    return [c.id, { sent, opened, replied }]
  }),
)

export function cityStats(cities: City[], live: Partial<Record<CityId, CityLive>>, utcMin: number): CityStats[] {
  return cities.map((c) => {
    const l = localMinutes(c.utc, utcMin)
    const lv = live[c.id] ?? { sent: 0, opened: 0, replied: 0 }
    return { ...c, ...lv, inWindow: l >= BUSINESS.start && l < BUSINESS.end, local: l }
  })
}
