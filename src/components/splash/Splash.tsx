import { useEffect, useRef, useState } from 'react'
import bus from '../../assets/splash/bus.png'
import carL from '../../assets/splash/carL.png'
import carR from '../../assets/splash/carR.png'
import cycle from '../../assets/splash/cycle.png'
import peek from '../../assets/splash/peek.png'
import walkA from '../../assets/splash/walkA.png'
import walkB from '../../assets/splash/walkB.png'
import walkP from '../../assets/splash/walkP.png'
import { frameAt, MARK_ORIGIN, SIZE, T_END } from './splashTimeline'
import './Splash.css'

const IMAGES = { walkA, walkP, walkB, cycle, carR, carL, bus, peek }
const VEHICLES = { cycle, carR, carL, bus }
const WALKER = { A: walkA, P: walkP, B: walkB }

// Timings in seconds, from the Figma prototype.
const HOLD = 1 // the finished logo stays this long
const FADE_MS = 600 // then dissolves into the next screen
const LOAD_LIMIT_MS = 2500 // slow connection: do not keep people waiting for the pictures

type SplashProps = {
  /** Called once, after the splash has finished and faded out. */
  onDone: () => void
}

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function loadImages() {
  return Promise.all(
    Object.values(IMAGES).map((src) => {
      const image = new Image()
      image.src = src
      return image.decode().catch(() => undefined)
    }),
  )
}

export default function Splash({ onDone }: SplashProps) {
  const [reduced] = useState(prefersReducedMotion)
  // Reduced motion: no journey, only the finished logo.
  const [time, setTime] = useState(reduced ? T_END : 0)
  const [ready, setReady] = useState(reduced)
  const [leaving, setLeaving] = useState(false)
  const done = useRef(onDone)

  useEffect(() => {
    done.current = onDone
  }, [onDone])

  useEffect(() => {
    if (reduced) return
    let active = true
    const start = () => active && setReady(true)
    const limit = window.setTimeout(start, LOAD_LIMIT_MS)
    Promise.all([loadImages(), document.fonts.ready]).then(start)
    return () => {
      active = false
      window.clearTimeout(limit)
    }
  }, [reduced])

  // Play the journey.
  useEffect(() => {
    if (!ready || reduced) return
    let request = 0
    let startedAt: number | undefined
    const tick = (now: number) => {
      startedAt ??= now
      const t = Math.min(T_END, (now - startedAt) / 1000)
      setTime(t)
      if (t < T_END) request = requestAnimationFrame(tick)
    }
    request = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(request)
  }, [ready, reduced])

  // Hold the finished logo, then leave.
  const finished = time >= T_END
  useEffect(() => {
    if (!finished) return
    const hold = window.setTimeout(() => setLeaving(true), HOLD * 1000)
    return () => window.clearTimeout(hold)
  }, [finished])

  useEffect(() => {
    if (!leaving) return
    const fade = window.setTimeout(() => done.current(), reduced ? 0 : FADE_MS)
    return () => window.clearTimeout(fade)
  }, [leaving, reduced])

  const frame = frameAt(time)
  const { camera, dot } = frame

  return (
    <div
      role="img"
      className={leaving ? 'splash splash--leaving' : 'splash'}
      style={{ transitionDuration: reduced ? '0ms' : `${FADE_MS}ms` }}
      aria-label="Moves. See the impact of how you move"
    >
      <span className="splash__backdrop" style={{ opacity: frame.backdrop }} />
      <svg
        className="splash__stage"
        viewBox="0 0 390 844"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        style={{ visibility: ready ? 'visible' : 'hidden' }}
      >
        <g transform={`translate(${camera.ox} ${camera.oy}) scale(${camera.s})`}>
          {frame.markShown ? (
            <path
              className="splash__line"
              transform={`translate(${MARK_ORIGIN.x} ${MARK_ORIGIN.y})`}
              d="M0 14.1667V6.25A6.25 6.25 0 0 1 12.5 6.25A6.25 6.25 0 0 1 25 6.25V20.8333A5 5 0 0 1 20 25.8333H10M12.5 6.25V14.1667"
            />
          ) : (
            <path className="splash__line" d={frame.route} />
          )}
          <circle className="splash__dot" cx={dot.x} cy={dot.y} r={dot.r} opacity={dot.opacity} />
          {frame.travellers.map(({ kind, opacity, pose }) => {
            if (!pose) return null
            const w = SIZE[kind].w / 36
            const h = SIZE[kind].h / 36
            const walker = kind === 'walk'
            return (
              <image
                key={kind}
                href={walker ? WALKER[frame.walkPose] : VEHICLES[kind]}
                x={-w / 2}
                // The walker pictures are taller than their box; the passing pose bobs up.
                y={-h / 2 - (walker && frame.walkPose === 'P' ? 4.938 / 36 : 0)}
                width={w}
                height={walker ? 181.459 / 36 : h}
                preserveAspectRatio="xMidYMid slice"
                opacity={opacity}
                transform={`translate(${pose.cx} ${pose.cy}) rotate(${-pose.tilt})`}
              />
            )
          })}
        </g>
        <text className="splash__word" x="142.5" y="413.8" opacity={frame.word}>
          moves
        </text>
        <text className="splash__tagline" x="195" y="463.7" opacity={frame.tagline}>
          See the impact of how you move
        </text>
        <image href={peek} x="118.07" y="359.8" width="28.4" height="47.36" opacity={frame.peek} />
      </svg>
    </div>
  )
}
