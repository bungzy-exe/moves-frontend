
type Point = { x: number; y: number }
type Segment = { L: number } | { r: number; turn: number } | { setH: number }
type Piece =
  | { kind: 'line'; s0: number; len: number; p0: Point; h: number }
  | { kind: 'arc'; s0: number; len: number; c: Point; r: number; a0: number; sg: number; h0: number }
type Kind = 'walk' | 'cycle' | 'carR' | 'carL' | 'bus'
type Side = 'L' | 'R'

const R2D = 180 / Math.PI
const cosd = (d: number) => Math.cos(d / R2D)
const sind = (d: number) => Math.sin(d / R2D)
const clamp01 = (v: number) => Math.max(0, Math.min(1, v))

// ---------- roads: straight lines and arcs, readable by distance travelled
function buildRoad(start: Point, heading: number, segments: Segment[]) {
  const pieces: Piece[] = []
  let p = { ...start }
  let h = heading
  let s = 0
  for (const g of segments) {
    if ('setH' in g) {
      h = g.setH
    } else if ('L' in g) {
      pieces.push({ kind: 'line', s0: s, len: g.L, p0: { ...p }, h })
      p = { x: p.x + g.L * cosd(h), y: p.y + g.L * sind(h) }
      s += g.L
    } else {
      const sg = Math.sign(g.turn)
      const a0 = h - sg * 90
      const c = { x: p.x - g.r * cosd(a0), y: p.y - g.r * sind(a0) }
      const len = (g.r * Math.abs(g.turn)) / R2D
      pieces.push({ kind: 'arc', s0: s, len, c, r: g.r, a0, sg, h0: h })
      p = { x: c.x + g.r * cosd(a0 + g.turn), y: c.y + g.r * sind(a0 + g.turn) }
      h += g.turn
      s += len
    }
  }
  const total = s
  function at(distance: number) {
    const sq = Math.max(0, Math.min(total, distance))
    const q = pieces.find((x) => sq <= x.s0 + x.len + 1e-9) ?? pieces[pieces.length - 1]
    const d = sq - q.s0
    if (q.kind === 'line') return { x: q.p0.x + d * cosd(q.h), y: q.p0.y + d * sind(q.h), h: q.h }
    const phase = ((q.sg * d) / q.r) * R2D
    return {
      x: q.c.x + q.r * cosd(q.a0 + phase),
      y: q.c.y + q.r * sind(q.a0 + phase),
      h: q.h0 + phase,
    }
  }
  return { at, total, bounds: pieces.map((x) => x.s0).concat([total]) }
}
type Road = ReturnType<typeof buildRoad>

// The loose journey road, and the exact logo line it turns into.
const loose = buildRoad({ x: 0, y: 22 }, -90, [
  { L: 13 }, { r: 9, turn: 160 }, { r: 3.5, turn: -140 }, { r: 7.5, turn: 160 },
  { L: 6 }, { r: 9, turn: 90 }, { L: 14 },
])
const mark = buildRoad({ x: 0, y: 14.16667 }, -90, [
  { L: 7.91667 }, { r: 6.25, turn: 180 }, { setH: -90 }, { r: 6.25, turn: 180 },
  { L: 14.58333 }, { r: 5, turn: 90 }, { L: 10 },
])
const END = loose.at(loose.total)
/** Where the logo sits in road units, so that its line end meets the end of the road. */
export const MARK_ORIGIN = { x: END.x - 10, y: END.y - 25.83333 }
const toWorld = (p: Point) => ({ x: MARK_ORIGIN.x + p.x, y: MARK_ORIGIN.y + p.y })

const lb = loose.bounds
const valleyMid = (lb[2] + lb[3]) / 2
const markArc = (a: number) => 7.91667 + (6.25 * a) / R2D
const LB = [0, lb[1], lb[2], valleyMid, lb[3], lb[4], lb[5], lb[6], lb[7]]
const MB = [
  0, 7.91667, markArc(160), markArc(180), markArc(180) + (6.25 * 20) / R2D,
  mark.bounds[2], mark.bounds[3], mark.bounds[4], mark.total,
]
function mapToMark(s: number) {
  for (let i = 0; i < LB.length - 1; i++) {
    if (s <= LB[i + 1] + 1e-9) {
      const f = (s - LB[i]) / (LB[i + 1] - LB[i])
      return MB[i] + f * (MB[i + 1] - MB[i])
    }
  }
  return MB[MB.length - 1]
}

// travellers: size in design pixels at 36x zoom, half wheelbase, facing
const K = 36
const HALF_LINE = 1.625
const SINK = 3 / 36
export const SIZE: Record<Kind, { w: number; h: number; hw: number }> = {
  walk: { w: 156, h: 165, hw: 0 },
  cycle: { w: 141.9, h: 165, hw: 0.34 },
  carR: { w: 215, h: 165.1, hw: 0.31 },
  carL: { w: 215, h: 165.1, hw: 0.31 },
  bus: { w: 215, h: 169.3, hw: 0.31 },
}
const FACE: Record<Kind, Side> = { walk: 'R', cycle: 'R', carR: 'R', carL: 'L', bus: 'L' }

function sideDistance(road: Road, q: Point, hint: number, side: Side) {
  let best = 1e9
  let bestS = hint
  for (let k = -40; k <= 40; k++) {
    const s = hint + (4 * k) / 40
    const p = road.at(s)
    const d = Math.hypot(q.x - p.x, q.y - p.y)
    if (d < best) {
      best = d
      bestS = s
    }
  }
  const p = road.at(bestS)
  const n = side === 'L' ? { x: sind(p.h), y: -cosd(p.h) } : { x: -sind(p.h), y: cosd(p.h) }
  return (Math.sign((q.x - p.x) * n.x + (q.y - p.y) * n.y) || 1) * best
}

// Centre and tilt of a traveller whose wheels (or feet) rest on the road at distance s.
function poseOnRoad(s: number, kind: Kind, side: Side) {
  const p = loose.at(s)
  const size = SIZE[kind]
  let tilt = FACE[kind] === 'R' ? -p.h : 180 - p.h
  if (kind === 'walk') tilt *= 0.3
  const up = { x: -sind(tilt), y: -cosd(tilt) }
  const forward = { x: cosd(tilt), y: -sind(tilt) }
  const half = (size.hw * size.w) / K
  const contacts = half ? [-half, 0, half] : [0]
  let t = HALF_LINE
  for (let it = 0; it < 6; it++) {
    const A = { x: p.x + up.x * t, y: p.y + up.y * t }
    let nearest = 1e9
    for (const c of contacts) {
      const q = { x: A.x + forward.x * c, y: A.y + forward.y * c }
      nearest = Math.min(nearest, sideDistance(loose, q, s, side))
    }
    t += HALF_LINE - SINK - nearest
  }
  const lift = t + size.h / 2 / K
  return { cx: p.x + up.x * lift, cy: p.y + up.y * lift, tilt }
}

// journey timing (start speed and end speed per stretch)
const S_CYCLE_CAR = lb[3] + (7.5 * 120) / R2D
const S_SWAP = lb[4] + 2.05
const S_CAR_BUS = lb[5] + (9 * 60) / R2D
const S_STOP = loose.total - 2.4
const S_START = 19.5
const PHASES: { d: number; v0: number; v1: number }[] = []
{
  let previous = S_START
  for (const [to, v0, v1] of [
    [27.5, 5, 5], [33.5, 5, 15], [S_CYCLE_CAR, 15, 15], [S_SWAP, 15, 15], [S_CAR_BUS, 15, 13],
    [S_CAR_BUS + 4.4, 13, 9], [S_STOP - 4.5, 9, 9], [S_STOP, 9, 0],
  ]) {
    PHASES.push({ d: (2 * (to - previous)) / (v0 + v1), v0, v1 })
    previous = to
  }
}
const T_STOP = PHASES.reduce((a, p) => a + p.d, 0)

function distanceAt(t: number) {
  let elapsed = 0
  let s = S_START
  for (const ph of PHASES) {
    if (t <= elapsed + ph.d) {
      const x = t - elapsed
      return s + ph.v0 * x + ((ph.v1 - ph.v0) * x * x) / (2 * ph.d)
    }
    elapsed += ph.d
    s += (ph.d * (ph.v0 + ph.v1)) / 2
  }
  return s
}
function timeAt(s: number) {
  let lo = 0
  let hi = T_STOP
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2
    if (distanceAt(mid) < s) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

const T_WALK_END = PHASES[0].d
const T_CYCLE_CAR = timeAt(S_CYCLE_CAR)
const T_SWAP = timeAt(S_SWAP)
const T_CAR_BUS = timeAt(S_CAR_BUS)
const PULL = 1.8
const T_PULL_START = T_STOP + 0.12
const T_PULL_END = T_PULL_START + PULL

/*The route line gives way to the exact logo drawing (same shape). */
export const T_MARK = T_PULL_END + 0.01
/*All motion is finished. */
export const T_END = 10.35

const easeCubic = (f: number) => (f < 0.5 ? 4 * f * f * f : 1 - Math.pow(-2 * f + 2, 3) / 2)
const pullProgress = (t: number) => easeCubic(clamp01((t - T_PULL_START) / PULL))

/* CSS-style "ease-in-out", cubic-bezier(0.42, 0, 0.58, 1). */
function easeInOut(x: number) {
  let lo = 0
  let hi = 1
  for (let i = 0; i < 30; i++) {
    const u = (lo + hi) / 2
    const bx = 3 * (1 - u) * (1 - u) * u * 0.42 + 3 * (1 - u) * u * u * 0.58 + u * u * u
    if (bx < x) lo = u
    else hi = u
  }
  const u = (lo + hi) / 2
  return 3 * (1 - u) * u * u + u * u * u
}
const ramp = (t: number, from: number, to: number) => clamp01((t - from) / (to - from))

//  the pull-back: the road bends into the logo while the camera zooms out
const COUNT = Math.ceil(loose.total / 0.3) + 1
const sLoose = Array.from({ length: COUNT }, (_, i) => (i * loose.total) / (COUNT - 1))
const sMark = sLoose.map(mapToMark)
const loosePoints = sLoose.map((s) => loose.at(s))
const markPoints = sMark.map((s) => toWorld(mark.at(s)))

function turtle(p: number) {
  const out = new Array<Point>(COUNT)
  out[COUNT - 1] = { x: END.x, y: END.y }
  for (let i = COUNT - 2; i >= 0; i--) {
    const hl = loose.at((sLoose[i] + sLoose[i + 1]) / 2).h
    let hm = mark.at((sMark[i] + sMark[i + 1]) / 2).h
    while (hm - hl > 180) hm -= 360
    while (hm - hl < -180) hm += 360
    const h = hl + p * (hm - hl)
    const dl = sLoose[i + 1] - sLoose[i]
    const d = dl + p * (sMark[i + 1] - sMark[i] - dl)
    out[i] = { x: out[i + 1].x - d * cosd(h), y: out[i + 1].y - d * sind(h) }
  }
  return out
}
const TURTLE_0 = turtle(0)
const TURTLE_1 = turtle(1)
const CUSP = sLoose.reduce(
  (best, x, i) => (Math.abs(x - valleyMid) < Math.abs(sLoose[best] - valleyMid) ? i : best),
  0,
)
const toPath = (points: Point[]) =>
  'M' + points.map((q) => `${q.x.toFixed(3)} ${q.y.toFixed(3)}`).join('L')

/* The road (p = 0), the logo line with its middle stem (p = 1), and everything between. */
function routePath(p: number) {
  const points = turtle(p).map((q, i) => ({
    x: q.x + (1 - p) * (loosePoints[i].x - TURTLE_0[i].x) + p * (markPoints[i].x - TURTLE_1[i].x),
    y: q.y + (1 - p) * (loosePoints[i].y - TURTLE_0[i].y) + p * (markPoints[i].y - TURTLE_1[i].y),
  }))
  const junction = points[CUSP]
  const stem = p > 0 ? toPath([junction, { x: junction.x, y: junction.y + p * 7.91667 }]) : ''
  return toPath(points) + stem
}
const LOOSE_PATH = routePath(0)

//  the destination dot (diameter 6 u in the logo)
const DOT_ARRIVAL_SCALE = 0.32
const DOT_ARRIVAL = { x: END.x - (0.59 + 0.4 + 3 * DOT_ARRIVAL_SCALE), y: END.y }
const DOT_FINAL = toWorld({ x: 0.83333, y: 25.83333 })

// camera
const MARK_CENTRE = toWorld({ x: 12.23, y: 13.6 })
const ICON_SCALE = 1.75
const ICON = { x: 75.125 + 1.75 * 12.23, y: 367.125 + 1.75 * 13.6 }
const STOP_POINT = loose.at(S_STOP)
const STOP_SCREEN = { x: 262, y: 580 }
const STOP_SCALE = 24

function pin(t: number, s: number, X: number, Y: number, scale: number) {
  const p = loose.at(s)
  return { t, ox: X - scale * p.x, oy: Y - scale * p.y, s: scale }
}
const tValley = timeAt(valleyMid)
const tCrest = timeAt(lb[3] + (7.5 * 70) / R2D)
const CAMERA = [
  pin(0, S_START, 118, 400, 36),
  pin(T_WALK_END, distanceAt(T_WALK_END), 212, 305, 36),
  pin(tValley, valleyMid, 200, 380, 36),
  pin(tCrest, distanceAt(tCrest), 205, 318, 36),
  pin(T_CYCLE_CAR, S_CYCLE_CAR, 290, 345, 36),
  pin(T_SWAP, S_SWAP, 335, -150, 36),
  pin(T_SWAP + 0.5, distanceAt(T_SWAP + 0.5), 300, 290, 36),
  pin(T_CAR_BUS, S_CAR_BUS, 245, 470, 36),
  pin(T_CAR_BUS + 0.85, distanceAt(T_CAR_BUS + 0.85), 170, 590, 34),
  pin(T_STOP - 0.7, distanceAt(T_STOP - 0.7), 215, 590, 28),
  pin(T_STOP, S_STOP, STOP_SCREEN.x, STOP_SCREEN.y, STOP_SCALE),
  pin(T_PULL_START, S_STOP, STOP_SCREEN.x, STOP_SCREEN.y, STOP_SCALE),
]

// Smooth curve through the camera positions that never overshoots (Fritsch-Carlson).
function monotone(xs: number[], ys: number[]) {
  const n = xs.length
  const d: number[] = []
  const m = new Array<number>(n)
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]))
  m[0] = d[0]
  m[n - 1] = d[n - 2]
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = 0
      m[i + 1] = 0
      continue
    }
    const a = m[i] / d[i]
    const b = m[i + 1] / d[i]
    const h = a * a + b * b
    if (h > 9) {
      const k = 3 / Math.sqrt(h)
      m[i] = k * a * d[i]
      m[i + 1] = k * b * d[i]
    }
  }
  return (x: number) => {
    if (x <= xs[0]) return ys[0]
    if (x >= xs[n - 1]) return ys[n - 1]
    let i = 0
    while (x > xs[i + 1]) i++
    const h = xs[i + 1] - xs[i]
    const t = (x - xs[i]) / h
    const t2 = t * t
    const t3 = t2 * t
    return (
      (2 * t3 - 3 * t2 + 1) * ys[i] +
      (t3 - 2 * t2 + t) * h * m[i] +
      (-2 * t3 + 3 * t2) * ys[i + 1] +
      (t3 - t2) * h * m[i + 1]
    )
  }
}
const cameraTimes = CAMERA.map((c) => c.t)
const cameraX = monotone(cameraTimes, CAMERA.map((c) => c.ox))
const cameraY = monotone(cameraTimes, CAMERA.map((c) => c.oy))
const cameraZoom = monotone(cameraTimes, CAMERA.map((c) => Math.log(c.s)))

function cameraAt(t: number) {
  if (t <= T_PULL_START) return { ox: cameraX(t), oy: cameraY(t), s: Math.exp(cameraZoom(t)) }
  const p = pullProgress(t)
  const s = Math.exp(Math.log(STOP_SCALE) + p * (Math.log(ICON_SCALE) - Math.log(STOP_SCALE)))
  const focus = {
    x: STOP_POINT.x + p * (MARK_CENTRE.x - STOP_POINT.x),
    y: STOP_POINT.y + p * (MARK_CENTRE.y - STOP_POINT.y),
  }
  const X = STOP_SCREEN.x + p * (ICON.x - STOP_SCREEN.x)
  const Y = STOP_SCREEN.y + p * (ICON.y - STOP_SCREEN.y)
  return { ox: X - s * focus.x, oy: Y - s * focus.y, s }
}

// who is visible when
const FADE = 0.04
const cross = (t: number, at: number) => ramp(t, at - FADE, at + FADE)
const STAGES: { kind: Kind; side: Side; from: number; to: number; opacity: (t: number) => number }[] = [
  { kind: 'walk', side: 'L', from: 0, to: T_WALK_END + 0.08, opacity: (t) => 1 - cross(t, T_WALK_END) },
  {
    kind: 'cycle', side: 'L', from: T_WALK_END - 0.08, to: T_CYCLE_CAR + 0.08,
    opacity: (t) => cross(t, T_WALK_END) * (1 - cross(t, T_CYCLE_CAR)),
  },
  {
    kind: 'carR', side: 'L', from: T_CYCLE_CAR - 0.08, to: T_SWAP + 0.02,
    opacity: (t) => (t < T_SWAP ? cross(t, T_CYCLE_CAR) : 0),
  },
  {
    kind: 'carL', side: 'R', from: T_SWAP - 0.02, to: T_CAR_BUS + 0.08,
    opacity: (t) => (t >= T_SWAP ? 1 - cross(t, T_CAR_BUS) : 0),
  },
  {
    kind: 'bus', side: 'R', from: T_CAR_BUS - 0.08, to: T_STOP,
    opacity: (t) => cross(t, T_CAR_BUS) * (1 - ramp(t, T_PULL_END - 0.9, T_PULL_END - 0.4)),
  },
]

const WALK_STEP = 0.16
const WALK_POSES = ['A', 'P', 'B', 'P'] as const

/* Everything needed to draw the splash at time t (seconds). */
export function frameAt(t: number) {
  const p = pullProgress(t)
  return {
    camera: cameraAt(t),
    route: p === 0 ? LOOSE_PATH : routePath(p),
    markShown: t >= T_MARK,
    walkPose: WALK_POSES[Math.floor(t / WALK_STEP) % 4],
    travellers: STAGES.map((stage) => {
      const opacity = stage.opacity(t)
      const time = Math.max(stage.from, Math.min(stage.to, t, T_STOP))
      const pose = opacity > 0 ? poseOnRoad(distanceAt(time), stage.kind, stage.side) : null
      return { kind: stage.kind, opacity, pose }
    }),
    dot: {
      x: DOT_ARRIVAL.x + p * (DOT_FINAL.x - DOT_ARRIVAL.x),
      y: DOT_ARRIVAL.y + p * (DOT_FINAL.y - DOT_ARRIVAL.y),
      r: 3 * (DOT_ARRIVAL_SCALE + p * (1 - DOT_ARRIVAL_SCALE)),
      opacity: ramp(t, T_PULL_START - 1.07, T_PULL_START - 0.42),
    },
    backdrop: easeInOut(ramp(t, T_PULL_END - 0.9, T_PULL_END)),
    word: easeInOut(ramp(t, 9.25, 9.95)),
    tagline: easeInOut(ramp(t, 9.4, 10.05)),
    peek: easeInOut(ramp(t, 9.55, 10.1)),
  }
}
