import type { FxPreviewKind } from "./fx-presets"

// Small stylised effect previews, drawn to read like the tiny pedal boards and
// plugin panels BandLab shows on effect cards and in the chain strip.

const KNOB = "#8e99a6"
const KNOB_DARK = "#4b545e"
const AMBER = "#f0a91f"
const TEAL = "#1fa8b4"
const BEIGE = "#b3a086"

function Header() {
  return <rect x="10" y="8" width="17" height="3" rx="1.5" fill="rgba(255,255,255,0.28)" />
}

function Knob({ cx, cy, r = 6 }: { cx: number; cy: number; r?: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill={KNOB} />
      <circle cx={cx} cy={cy} r={r * 0.36} fill={KNOB_DARK} />
    </g>
  )
}

export function FxPreview({
  kind,
  size = 56,
  className,
}: {
  kind: FxPreviewKind
  size?: number
  className?: string
}) {
  const background = kind === "fadersBeige" ? BEIGE : "#1b1f24"
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={className}
      style={{ borderRadius: 10, background, flexShrink: 0 }}
    >
      {kind === "gate" && (
        <g>
          <Header />
          <path d="M7 45 C 16 45, 19 19, 32 19 S 48 45, 57 45" fill="none" stroke={AMBER} strokeWidth="2.4" strokeLinecap="round" />
          <line x1="22" y1="48" x2="22" y2="58" stroke="rgba(255,255,255,0.35)" strokeWidth="1.6" />
          <circle cx="22" cy="51" r="1.8" fill={AMBER} />
          <line x1="42" y1="48" x2="42" y2="58" stroke="rgba(255,255,255,0.35)" strokeWidth="1.6" />
          <circle cx="42" cy="54" r="1.8" fill={AMBER} />
          <circle cx="12" cy="14" r="1" fill="rgba(255,255,255,0.4)" />
          <circle cx="52" cy="14" r="1" fill="rgba(255,255,255,0.4)" />
        </g>
      )}

      {kind === "sliders" && (
        <g>
          <Header />
          {[22, 30, 38].map((y, index) => (
            <g key={y}>
              <rect x="10" y={y} width="44" height="4.5" rx="2.2" fill="rgba(255,255,255,0.16)" />
              <rect x="22" y={y} width={[14, 20, 9][index]} height="4.5" rx="2.2" fill="rgba(255,255,255,0.55)" />
              <circle cx={[15, 47, 26][index]} cy={y + 2.2} r="3" fill="#e9edf2" />
            </g>
          ))}
          <Knob cx={19} cy={52} r={5} />
          <Knob cx={33} cy={52} r={5} />
          <Knob cx={47} cy={52} r={5} />
        </g>
      )}

      {kind === "fadersTeal" && (
        <g>
          <Header />
          <rect x="10" y="15" width="44" height="9" rx="3" fill={TEAL} />
          <Knob cx={20} cy={36} r={6} />
          <Knob cx={44} cy={36} r={6} />
          <Knob cx={20} cy={52} r={5} />
          <Knob cx={44} cy={52} r={5} />
        </g>
      )}

      {kind === "spectrum" && (
        <g>
          <Header />
          <polyline
            points="8,40 17,35 26,38 35,29 45,32 56,24"
            fill="none"
            stroke="#2fd6e0"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {[
            [17, 35],
            [35, 29],
            [45, 32],
          ].map(([cx, cy]) => (
            <circle key={cx} cx={cx} cy={cy} r="2.8" fill="#e9edf2" />
          ))}
          <rect x="24" y="48" width="16" height="4" rx="2" fill="rgba(255,255,255,0.55)" />
        </g>
      )}

      {kind === "knobs4" && (
        <g>
          <Header />
          <Knob cx={21} cy={28} r={7} />
          <Knob cx={43} cy={28} r={7} />
          <Knob cx={21} cy={48} r={7} />
          <Knob cx={43} cy={48} r={7} />
        </g>
      )}

      {kind === "limiter" && (
        <g>
          <Header />
          <rect x="11" y="24" width="15" height="24" rx="3" fill="#1b7f8a" />
          <rect x="31" y="17" width="15" height="31" rx="3" fill={TEAL} />
          <rect x="50" y="30" width="7" height="18" rx="2.5" fill="rgba(255,255,255,0.25)" />
        </g>
      )}

      {kind === "knobs3" && (
        <g>
          <Header />
          <Knob cx={17} cy={33} r={7.5} />
          <Knob cx={32} cy={33} r={7.5} />
          <Knob cx={47} cy={33} r={7.5} />
          <circle cx="24" cy="51" r="2.6" fill={KNOB} />
          <circle cx="40" cy="51" r="2.6" fill={KNOB} />
        </g>
      )}

      {kind === "knobs2" && (
        <g>
          <Header />
          <Knob cx={21} cy={26} r={6.5} />
          <Knob cx={43} cy={26} r={6.5} />
          <rect x="11" y="44" width="42" height="5" rx="2.5" fill="rgba(255,255,255,0.16)" />
          <circle cx="30" cy="46.5" r="3.4" fill="#e9edf2" />
        </g>
      )}

      {kind === "bars" && (
        <g>
          <Header />
          {[
            [13, 28],
            [19, 19],
            [25, 26],
            [31, 12],
            [37, 23],
            [43, 17],
            [49, 30],
          ].map(([x, y]) => (
            <rect key={x} x={x} y={y} width="3.4" height={54 - y} rx="1.7" fill={AMBER} opacity="0.85" />
          ))}
          <circle cx="16" cy="14" r="1.2" fill="rgba(255,255,255,0.5)" />
          <circle cx="52" cy="13" r="1.2" fill="rgba(255,255,255,0.5)" />
        </g>
      )}

      {kind === "fadersBeige" && (
        <g>
          {[12, 22, 32, 42, 52].map((x, index) => (
            <g key={x}>
              <line x1={x} y1="12" x2={x} y2="48" stroke="#6f604d" strokeWidth="1.8" />
              <rect x={x - 3.4} y={[18, 28, 14, 34, 22][index]} width="6.8" height="8" rx="1.6" fill="#f4efe7" />
            </g>
          ))}
          <circle cx="30" cy="54" r="3" fill="#f4efe7" />
        </g>
      )}

      {kind === "strips" && (
        <g>
          <Header />
          <rect x="12" y="17" width="11" height="34" rx="3" fill="#1b7f8a" />
          <rect x="26.5" y="23" width="11" height="28" rx="3" fill={TEAL} />
          <rect x="41" y="14" width="11" height="37" rx="3" fill="#2c7a9c" />
        </g>
      )}

      {kind === "knob" && (
        <g>
          <Header />
          <circle cx="32" cy="36" r="14" fill={KNOB} />
          <circle cx="32" cy="36" r="6" fill={KNOB_DARK} />
          <line x1="32" y1="36" x2="40" y2="25" stroke="#e9edf2" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}

      {kind === "tube" && (
        <g>
          <Header />
          <circle cx="32" cy="36" r="13" fill="#17535a" />
          <circle cx="32" cy="36" r="8" fill="#2fa9b6" />
          <circle cx="32" cy="36" r="3" fill="#f3fbfc" />
          <line x1="14" y1="52" x2="50" y2="52" stroke="rgba(255,255,255,0.25)" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
    </svg>
  )
}
