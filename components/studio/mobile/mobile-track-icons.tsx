import type { SVGProps } from "react"

type IconProps = { size?: number } & Omit<SVGProps<SVGSVGElement>, "width" | "height">

function Svg({ size = 24, children, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      {children}
    </svg>
  )
}

export function SheetIconMic(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="8.7" y="2.6" width="6.6" height="11.2" rx="3.3" fill="currentColor" />
      <path d="M5.6 10.8a6.4 6.4 0 0 0 12.8 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M12 17.2v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M8.8 21.2h6.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </Svg>
  )
}

export function SheetIconGuitar(props: IconProps) {
  return (
    <Svg {...props}>
      <g transform="rotate(-42 12 12)">
        <path d="M12 2.2v3.2" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        <rect x="10.1" y="5" width="3.8" height="11.6" rx="1.1" fill="currentColor" />
        <path
          d="M9.2 12.8c-1.9 0-2.6 1.5-3.1 2.6-.5 1.2-1.2 1.8-1.2 3.3 0 2.2 1.8 3.6 3.3 3.3.9-.2 1.4-.9 2.2-.9h3.2c.8 0 1.3.7 2.2.9 1.5.3 3.3-1.1 3.3-3.3 0-1.5-.7-2.1-1.2-3.3-.5-1.1-1.2-2.6-3.1-2.6"
          fill="currentColor"
        />
        <circle cx="12" cy="16.3" r="1.7" fill="var(--icon-cut, #00b8c8)" />
        <path d="M6.9 17.9h3.2M13.9 17.9h3.2" stroke="var(--icon-cut, #00b8c8)" strokeWidth="0.9" strokeLinecap="round" />
      </g>
    </Svg>
  )
}

export function SheetIconLooper(props: IconProps) {
  return (
    <Svg {...props}>
      {[5.2, 12, 18.8].map((cy) =>
        [5.2, 12, 18.8].map((cx) =>
          cx === 12 && cy === 12 ? null : <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="1.9" fill="currentColor" />,
        ),
      )}
    </Svg>
  )
}

export function SheetIconKeys(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="3" y="4" width="18" height="16" rx="2.2" stroke="currentColor" strokeWidth="1.9" />
      <path d="M7.8 4v9.3M12 4v9.3M16.2 4v9.3" stroke="currentColor" strokeWidth="1.7" />
      <path d="M3.7 15h16.6" stroke="currentColor" strokeWidth="1.7" />
      <rect x="6.7" y="4.8" width="2.2" height="5.4" rx="0.6" fill="currentColor" />
      <rect x="10.9" y="4.8" width="2.2" height="5.4" rx="0.6" fill="currentColor" />
      <rect x="15.1" y="4.8" width="2.2" height="5.4" rx="0.6" fill="currentColor" />
    </Svg>
  )
}

export function SheetIconSampler(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 10v4M7 7.5v9M10 4.5v15M13 8v8M16 5.5v13M19.5 9v6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </Svg>
  )
}

export function SheetIconDrumMachine(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="3.4" y="3.4" width="17.2" height="17.2" rx="2.6" stroke="currentColor" strokeWidth="1.8" />
      {[7.5, 12, 16.5].map((cy) =>
        [7.5, 12, 16.5].map((cx) => <rect key={`${cx}-${cy}`} x={cx - 1.3} y={cy - 1.3} width="2.6" height="2.6" rx="0.6" fill="currentColor" />),
      )}
    </Svg>
  )
}

export function SheetIconPalette(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8 8.7v6.6M12 7.2v9.6M16 8.7v6.6" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      <circle cx="8" cy="9.8" r="1.7" fill="currentColor" />
      <circle cx="12" cy="14" r="1.7" fill="currentColor" />
      <circle cx="16" cy="10.6" r="1.7" fill="currentColor" />
    </Svg>
  )
}

export function SheetIconSongStarter(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="3.3" y="3.3" width="17.4" height="17.4" rx="2.4" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8.4 15.6V9.2l6.6-1.8v6.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="6.9" cy="15.8" r="1.8" fill="currentColor" />
      <circle cx="13.4" cy="14" r="1.8" fill="currentColor" />
      <path d="M14.7 6.2l.5 1.5 1.5.5-1.5.5-.5 1.5-.5-1.5-1.5-.5 1.5-.5.5-1.5Z" fill="currentColor" />
    </Svg>
  )
}

export function SheetIconImport(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M9.3 17.6V5.8l9-1.9v11.7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="6.6" cy="18" rx="2.8" ry="2.2" fill="currentColor" />
      <ellipse cx="15.6" cy="15.8" rx="2.8" ry="2.2" fill="currentColor" />
      <path d="M4.8 5.2v4.4M2.6 7.4H7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </Svg>
  )
}

export function SheetIconSounds(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M3 16.6c2-3.4 3.2-3.4 4.5-1.2s2.5 2.2 3.8 0 2.5-2.2 3.8 0 2.5 2.2 3.8 0 1.9-2.1 3.1-.6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M3 12.4c2-3.4 3.2-3.4 4.5-1.2s2.5 2.2 3.8 0 2.5-2.2 3.8 0 2.5 2.2 3.8 0 1.9-2.1 3.1-.6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M3 8.2c2-3.4 3.2-3.4 4.5-1.2s2.5 2.2 3.8 0 2.5-2.2 3.8 0 2.5 2.2 3.8 0 1.9-2.1 3.1-.6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  )
}

export function SheetIconBeats(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="8.8" stroke="currentColor" strokeWidth="1.8" />
      <path d="M7.2 13.6l2.6-3.8 2.9 3.5 2.2-3.2 1.9 2.9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  )
}
