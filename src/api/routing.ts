import type { Mode } from '../data/modes'

export type Point = { lat: number; lon: number }

export type RouteEstimate = { distanceKm: number; durationMin: number }

export type RouteResult =
  | { status: 'ok'; estimate: RouteEstimate }
  | { status: 'not-supported' }
  | { status: 'unreachable' }

// Car uses the OSRM demo server. Its walking and cycling profiles return the car
// route, so walking and cycling use the FOSSGIS servers (checked 2026-12-11).
const SERVERS: Partial<Record<Mode, string>> = {
  car: 'https://router.project-osrm.org/route/v1/driving',
  walk: 'https://routing.openstreetmap.de/routed-foot/route/v1/driving',
  bike: 'https://routing.openstreetmap.de/routed-bike/route/v1/driving',
}

export function canEstimate(mode: Mode) {
  return SERVERS[mode] !== undefined
}

export async function estimateRoute(mode: Mode, from: Point, to: Point): Promise<RouteResult> {
  const server = SERVERS[mode]
  if (!server) return { status: 'not-supported' }

  try {
    const url = `${server}/${from.lon},${from.lat};${to.lon},${to.lat}?overview=false`
    const response = await fetch(url)
    if (!response.ok) return { status: 'unreachable' }
    const data = (await response.json()) as {
      code: string
      routes?: { distance: number; duration: number }[]
    }
    const route = data.routes?.[0]
    if (data.code !== 'Ok' || !route) return { status: 'unreachable' }
    return {
      status: 'ok',
      estimate: {
        distanceKm: Math.max(0.1, Math.round(route.distance / 100) / 10),
        durationMin: Math.max(1, Math.round(route.duration / 60)),
      },
    }
  } catch {
    return { status: 'unreachable' }
  }
}