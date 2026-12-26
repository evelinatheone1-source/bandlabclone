import type { CSSProperties } from "react"

// Deterministic pseudo-random values keep the server and client markup identical.
function seeded(seed: number) {
  const value = Math.sin(seed * 12.9898) * 43758.5453
  return value - Math.floor(value)
}

const FLAKES = Array.from({ length: 46 }, (_, index) => {
  const a = seeded(index + 1)
  const b = seeded(index + 53)
  const c = seeded(index + 107)
  const d = seeded(index + 157)
  return {
    left: Math.round(a * 1000) / 10,
    size: Math.round((3.5 + b * 7) * 10) / 10,
    duration: Math.round((10 + c * 16) * 10) / 10,
    delay: Math.round(d * 24 * 10) / 10,
    drift: Math.round((a - 0.5) * 140),
    opacity: Math.round((0.4 + d * 0.5) * 100) / 100,
  }
})

export function Snowfall() {
  return (
    <div className="christmas-snow" aria-hidden="true">
      {FLAKES.map((flake, index) => (
        <span
          key={index}
          className="snowflake"
          style={
            {
              left: `${flake.left}%`,
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              animationDuration: `${flake.duration}s`,
              animationDelay: `-${flake.delay}s`,
              opacity: flake.opacity,
              "--snow-drift": `${flake.drift}px`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  )
}

export function ChristmasScene() {
  return (
    <div className="christmas-scene" aria-hidden="true">
      <div className="christmas-banner" />
      <Snowfall />
    </div>
  )
}
