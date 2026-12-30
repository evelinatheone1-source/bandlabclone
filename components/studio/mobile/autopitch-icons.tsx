import type { ReactNode } from "react"

export type AutoPitchGlyph =
  | "classic"
  | "duet"
  | "harmony"
  | "atom"
  | "third"
  | "chip"
  | "rap"
  | "stone"
  | "yummy"
  | "playcard"
  | "ocean"
  | "telephone"
  | "simulacrum"
  | "ultrashift"
  | "hyper"
  | "bitz"
  | "amped"
  | "applex"
  | "robot"
  | "futurescape"
  | "krafty"
  | "gorgon"
  | "halo"
  | "drone"

// Line glyphs traced after the BandLab AutoPitch preset row: 24px box, rounded joins, currentColor.
const GLYPHS: Record<AutoPitchGlyph, ReactNode> = {
  classic: (
    <>
      <rect x="5.2" y="5.2" width="11.6" height="11.6" rx="1.6" transform="rotate(45 11 11)" />
      <circle cx="16.7" cy="7.3" r="1.15" fill="currentColor" stroke="none" />
    </>
  ),
  duet: (
    <>
      <circle cx="7.6" cy="12" r="3.6" />
      <circle cx="16.4" cy="12" r="3.6" />
      <path d="M11.2 12h1.6" />
      <circle cx="7.6" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="16.4" cy="12" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  harmony: (
    <>
      <path d="M4 8.2c1.3-1 2.7-1 4 0s2.7 1 4 0 2.7-1 4 0 2.7 1 4 0" />
      <path d="M4 12c1.3-1 2.7-1 4 0s2.7 1 4 0 2.7-1 4 0 2.7 1 4 0" />
      <path d="M4 15.8c1.3-1 2.7-1 4 0s2.7 1 4 0 2.7-1 4 0 2.7 1 4 0" />
    </>
  ),
  atom: (
    <>
      <ellipse cx="12" cy="12" rx="8" ry="3.4" />
      <ellipse cx="12" cy="12" rx="8" ry="3.4" transform="rotate(60 12 12)" />
      <ellipse cx="12" cy="12" rx="8" ry="3.4" transform="rotate(120 12 12)" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
    </>
  ),
  third: (
    <>
      <circle cx="9" cy="12" r="5.2" />
      <circle cx="15" cy="12" r="5.2" />
    </>
  ),
  chip: (
    <>
      <path d="M5 16.5V9.5h4V14h4V7.6h4v5.4h2" />
      <path d="M5 16.5h5.5" />
    </>
  ),
  rap: (
    <>
      <circle cx="12" cy="12" r="8.2" />
      <path d="M6.8 12c1.1-2.7 2.4 2.7 3.5 0s2.4 2.7 3.5 0 2.4 2.7 3.5 0" />
    </>
  ),
  stone: (
    <>
      <path d="M12 4.4 18 9l-2.3 9.2H8.3L6 9z" />
      <path d="M6 9h12M12 4.4l-3 4.6 3 9.2 3-9.2z" />
    </>
  ),
  yummy: (
    <>
      <path d="M5 18.5 8.4 9.6c3.3.5 6 2.5 7 5.8z" />
      <path d="M14 7.4l1.3-2.2M17.3 11l2.1-.4M16.5 8.9l1.5-1.3" />
    </>
  ),
  playcard: (
    <>
      <rect x="6.6" y="4.6" width="10.8" height="14.8" rx="1.8" />
      <path d="M12 8.6l2.3 4-2.3 4-2.3-4z" />
    </>
  ),
  ocean: (
    <>
      <path d="M4.5 9.2c1.4-1.2 2.8-1.2 4.2 0s2.8 1.2 4.2 0 2.8-1.2 4.2 0 2.8 1.2 4.2 0" />
      <path d="M4.5 13.2c1.4-1.2 2.8-1.2 4.2 0s2.8 1.2 4.2 0 2.8-1.2 4.2 0 2.8 1.2 4.2 0" />
      <path d="M6.5 17c1.4-1 2.8-1 4.2 0s2.8 1 4.2 0 2.8-1 4.2 0" />
    </>
  ),
  telephone: (
    <>
      <rect x="7.6" y="3.8" width="8.8" height="16.4" rx="1.8" />
      <path d="M10.4 6.4h3.2M10.6 17h2.8" />
    </>
  ),
  simulacrum: (
    <>
      <circle cx="12" cy="12" r="8.2" />
      <path d="M14.8 8.4c-1.2-1.5-4.4-1.3-4.4.9 0 1.9 3.6 1.4 3.6 3.6 0 1.9-3.3 2.2-4.6.6" />
    </>
  ),
  ultrashift: (
    <>
      <path d="M12 4.6 17.6 10H6.4z" />
      <path d="M12 11.2 17.6 16.6H6.4z" />
      <path d="M12 17.4v2.2" />
    </>
  ),
  hyper: (
    <>
      <path d="M5.6 5.6 18.4 18.4M18.4 5.6 5.6 18.4" />
      <path d="M5.6 12h12.8" />
    </>
  ),
  bitz: (
    <>
      <rect x="4.6" y="4.6" width="14.8" height="14.8" rx="1.6" />
      <path d="M8 15.2V9.6h3.2v5.6H16V8.2" />
    </>
  ),
  amped: (
    <>
      <path d="M5.6 13.6 12 7l6.4 6.6" />
      <path d="M5.6 18.2 12 11.6l6.4 6.6" />
    </>
  ),
  applex: (
    <>
      <path d="M12.2 7.6c-3-1.6-6.4.6-6.4 4.4 0 3.5 2.6 7 5.4 7 .7 0 1-.4 1.8-.4s1.1.4 1.8.4c2.8 0 5.4-3.5 5.4-7 0-3.8-3.4-6-6.4-4.4" />
      <path d="M12.2 7.4c0-1.8 1.1-3 2.8-3.3" />
    </>
  ),
  robot: (
    <>
      <rect x="5.6" y="7.4" width="12.8" height="11.2" rx="2.4" />
      <path d="M12 4.2v3.2M9 12.6h1.2M13.8 12.6H15M9.6 15.6h4.8" />
      <circle cx="12" cy="3.8" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  futurescape: (
    <>
      <path d="M9.4 4.6 14.8 9.4 9.4 14.2 4 9.4z" />
      <path d="M15.6 12.4l3.4 3-3.4 3-3.4-3z" />
      <path d="M18.6 5.2v3.4M16.9 6.9h3.4" />
    </>
  ),
  krafty: (
    <>
      <path d="M6.2 17.8 15 9" />
      <path d="M15.6 4.6l.9 2 2 .9-2 .9-.9 2-.9-2-2-.9 2-.9z" />
      <path d="M18.6 13.4l.6 1.3 1.3.6-1.3.6-.6 1.3-.6-1.3-1.3-.6 1.3-.6z" />
    </>
  ),
  gorgon: (
    <>
      <path d="M6 8.4h9.6c1.5 0 2.4 2.4 0 2.8H7.4c-1.6 0-1.6 3.2 0 3.2h9.2" />
      <path d="M6 15.6h2" />
    </>
  ),
  halo: (
    <>
      <path d="M12 4.2 18.6 9l-2.5 10H7.9L5.4 9z" />
      <path d="M12 8.4 15 10.6l-1.1 4.6h-3.8L9 10.6z" />
    </>
  ),
  drone: (
    <>
      <rect x="9.6" y="9.6" width="4.8" height="4.8" rx="1.2" />
      <circle cx="6.4" cy="6.4" r="2" />
      <circle cx="17.6" cy="6.4" r="2" />
      <circle cx="6.4" cy="17.6" r="2" />
      <circle cx="17.6" cy="17.6" r="2" />
      <path d="M7.9 7.9l1.7 1.7M16.1 7.9l-1.7 1.7M7.9 16.1l1.7-1.7M16.1 16.1l-1.7-1.7" />
    </>
  ),
}

export function AutoPitchGlyphIcon({
  name,
  size = 22,
  strokeWidth = 1.6,
  className,
}: {
  name: AutoPitchGlyph
  size?: number
  strokeWidth?: number
  className?: string
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {GLYPHS[name]}
    </svg>
  )
}
