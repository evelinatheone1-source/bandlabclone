"use client"

import {
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type PointerEvent as ReactPointerEvent,
} from "react"
import { cn } from "@/lib/utils"
import { useStudio } from "./studio-context"
import { keyLabel, clamp } from "./studio-state"
import { useAutoPitch } from "./use-auto-pitch"
import { AutoPitchPanel } from "./AutoPitchPanel"
import { MobileIconTrackMic } from "./mobile-icons"
import {
  IconChevronDown,
  IconCrown,
  IconPresetAppleX,
  IconPresetAmped,
  IconPresetBigHarmony,
  IconPresetBitz,
  IconPresetChip,
  IconPresetClassic,
  IconPresetDrone,
  IconPresetDuet,
  IconPresetFuturescape,
  IconPresetGorgon,
  IconPresetHalo,
  IconPresetHyper,
  IconPresetKrafty,
  IconPresetModernRap,
  IconPresetNatural,
  IconPresetOcean,
  IconPresetPlayCard,
  IconPresetRobot,
  IconPresetSimulacrum,
  IconPresetStone,
  IconPresetTelephone,
  IconPresetThird,
  IconPresetUltrashift,
  IconPresetYummy,
  IconSliders,
  IconX,
} from "./icons"
import { AUTOPITCH_SCALES, midiNoteLabel } from "@/src/audio/autopitch/scaleUtils"
import {
  AUTOPITCH_PRESETS,
  type AutoPitchCategoryId,
  type AutoPitchPresetId,
  type AutoPitchSettings,
  type AutoPitchSnapshot,
} from "@/src/audio/autopitch/types"

// The phone AutoPitch screen is traced from the BandLab iOS capture: one large
// circular dial whose decorative "skin" changes per category, a category tab row
// and a row of style presets. The dial lives inside the track-list region so the
// studio header and the transport footer stay visible behind it.

type GlyphProps = { size?: number; className?: string }

const PRESET_ICON: Record<AutoPitchPresetId, ComponentType<GlyphProps>> = {
  classic: IconPresetClassic,
  duet: IconPresetDuet,
  "big-harmony": IconPresetBigHarmony,
  natural: IconPresetNatural,
  third: IconPresetThird,
  chip: IconPresetChip,
  "modern-rap": IconPresetModernRap,
  stone: IconPresetStone,
  yummy: IconPresetYummy,
  "play-card": IconPresetPlayCard,
  ocean: IconPresetOcean,
  telephone: IconPresetTelephone,
  simulacrum: IconPresetSimulacrum,
  ultrashift: IconPresetUltrashift,
  hyper: IconPresetHyper,
  bitz: IconPresetBitz,
  amped: IconPresetAmped,
  applex: IconPresetAppleX,
  robot: IconPresetRobot,
  futurescape: IconPresetFuturescape,
  krafty: IconPresetKrafty,
  gorgon: IconPresetGorgon,
  halo: IconPresetHalo,
  drone: IconPresetDrone,
}

const CATEGORIES: { id: AutoPitchCategoryId; label: string; tint: string }[] = [
  { id: "essentials", label: "Essentials", tint: "text-blue" },
  { id: "hip-hop", label: "Hip Hop", tint: "text-brand" },
  { id: "hyperpop", label: "Hyperpop", tint: "text-orange" },
  { id: "sci-fi", label: "Sci-Fi", tint: "text-cyan" },
]

const PRESETS_BY_CATEGORY: Record<AutoPitchCategoryId, AutoPitchPresetId[]> = {
  essentials: ["classic", "duet", "big-harmony", "natural", "third", "chip"],
  "hip-hop": ["modern-rap", "stone", "yummy", "play-card", "ocean", "telephone"],
  hyperpop: ["simulacrum", "ultrashift", "hyper", "bitz", "amped", "applex"],
  "sci-fi": ["robot", "futurescape", "krafty", "gorgon", "halo", "drone"],
}

// --- Ring skin geometry -----------------------------------------------------

const CENTER = 120
const RING_START = -158
const RING_SPAN = 316

function polar(radius: number, deg: number): [number, number] {
  const rad = (deg * Math.PI) / 180
  return [CENTER + radius * Math.sin(rad), CENTER - radius * Math.cos(rad)]
}

function round(value: number): number {
  return Number(value.toFixed(2))
}

/** Essentials: a tight band of radial stripes. */
function EssentialsRing() {
  const count = 46
  return (
    <g>
      {Array.from({ length: count }, (_, index) => {
        const t = index / (count - 1)
        const deg = RING_START + t * RING_SPAN
        const [x1, y1] = polar(80, deg)
        const [x2, y2] = polar(92, deg)
        return (
          <line
            key={index}
            x1={round(x1)}
            y1={round(y1)}
            x2={round(x2)}
            y2={round(y2)}
            stroke="currentColor"
            strokeWidth={3.4}
            strokeLinecap="round"
          />
        )
      })}
    </g>
  )
}

/** Hyperpop: tapered ticks that grow towards the open ends of the gauge. */
function HyperpopRing() {
  const count = 34
  return (
    <g>
      {Array.from({ length: count }, (_, index) => {
        const t = index / (count - 1)
        const deg = RING_START + t * RING_SPAN
        const edge = Math.abs(t - 0.5) * 2
        const outer = 88 + 24 * Math.pow(edge, 1.7)
        const [x1, y1] = polar(78, deg)
        const [x2, y2] = polar(outer, deg)
        return (
          <line
            key={index}
            x1={round(x1)}
            y1={round(y1)}
            x2={round(x2)}
            y2={round(y2)}
            stroke="currentColor"
            strokeWidth={4}
            strokeLinecap="round"
          />
        )
      })}
    </g>
  )
}

/** Sci-Fi: a single continuous sine wave running around the gauge. */
function SciFiRing() {
  const steps = 150
  const points = Array.from({ length: steps + 1 }, (_, index) => {
    const t = index / steps
    const deg = RING_START + t * RING_SPAN
    const radius = 88 + 8 * Math.sin(t * Math.PI * 22)
    const [x, y] = polar(radius, deg)
    return `${round(x)},${round(y)}`
  }).join(" ")
  return (
    <polyline
      points={points}
      fill="none"
      stroke="currentColor"
      strokeWidth={4.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  )
}

function arcPath(radius: number, startDeg: number, endDeg: number): string {
  const [x1, y1] = polar(radius, startDeg)
  const [x2, y2] = polar(radius, endDeg)
  const large = Math.abs(endDeg - startDeg) > 180 ? 1 : 0
  return `M ${round(x1)} ${round(y1)} A ${radius} ${radius} 0 ${large} 1 ${round(x2)} ${round(y2)}`
}

function flamePath(deg: number, inner: number, outer: number): string {
  const [bx, by] = polar(inner, deg)
  const [tx, ty] = polar(outer, deg)
  const [l1x, l1y] = polar(inner + (outer - inner) * 0.45, deg - 9)
  const [r1x, r1y] = polar(inner + (outer - inner) * 0.45, deg + 9)
  const [l2x, l2y] = polar(inner + (outer - inner) * 0.75, deg - 5)
  const [r2x, r2y] = polar(inner + (outer - inner) * 0.75, deg + 5)
  return `M ${round(bx)} ${round(by)} C ${round(l1x)} ${round(l1y)} ${round(l2x)} ${round(l2y)} ${round(tx)} ${round(ty)} C ${round(r2x)} ${round(r2y)} ${round(r1x)} ${round(r1y)} ${round(bx)} ${round(by)} Z`
}

/** Hip Hop: a base arc wrapped in flames with a couple of floating embers. */
function HipHopRing() {
  const flames = [RING_START + RING_SPAN * 0.24, RING_START + RING_SPAN * 0.5, RING_START + RING_SPAN * 0.76]
  const emberA = polar(98, RING_START + RING_SPAN * 0.14)
  const emberB = polar(98, RING_START + RING_SPAN * 0.86)
  return (
    <g>
      <path
        d={arcPath(86, RING_START, RING_START + RING_SPAN)}
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
        strokeLinecap="round"
      />
      {flames.map((deg, index) => (
        <path key={index} d={flamePath(deg, 78, index === 1 ? 108 : 100)} fill="currentColor" />
      ))}
      <circle cx={round(emberA[0])} cy={round(emberA[1])} r={2.6} fill="currentColor" />
      <circle cx={round(emberB[0])} cy={round(emberB[1])} r={2.6} fill="currentColor" />
    </g>
  )
}

function StyleRing({ category }: { category: AutoPitchCategoryId }) {
  switch (category) {
    case "essentials":
      return <EssentialsRing />
    case "hip-hop":
      return <HipHopRing />
    case "hyperpop":
      return <HyperpopRing />
    case "sci-fi":
      return <SciFiRing />
  }
}

// --- Dial -------------------------------------------------------------------

function amountLabel(value: number): string {
  return value >= 90 ? "Heaviest" : value >= 65 ? "Heavy" : value >= 35 ? "Medium" : "Light"
}

function AutoPitchDial({
  category,
  tint,
  value,
  onChange,
  onCommit,
  snapshot,
}: {
  category: AutoPitchCategoryId
  tint: string
  value: number
  onChange: (value: number) => void
  onCommit: () => void
  snapshot: AutoPitchSnapshot
}) {
  const dragRef = useRef<{ startY: number; startValue: number } | null>(null)
  const pointerDeg = RING_START + (value / 100) * RING_SPAN
  const [px1, py1] = polar(32, pointerDeg)
  const [px2, py2] = polar(64, pointerDeg)
  const status = snapshot.status
  const showStage = snapshot.micActive || snapshot.processing

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label="AutoPitch Amount"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      aria-valuetext={`${value}% · ${amountLabel(value)}`}
      className="relative size-[240px] touch-none select-none"
      style={{ cursor: "ns-resize" }}
      onPointerDown={(event: ReactPointerEvent<HTMLDivElement>) => {
        event.preventDefault()
        event.currentTarget.setPointerCapture(event.pointerId)
        dragRef.current = { startY: event.clientY, startValue: value }
      }}
      onPointerMove={(event) => {
        const drag = dragRef.current
        if (!drag) return
        const delta = ((drag.startY - event.clientY) / 160) * 100
        onChange(Math.round(clamp(drag.startValue + delta, 0, 100) / 5) * 5)
      }}
      onPointerUp={(event) => {
        if (!dragRef.current) return
        dragRef.current = null
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId)
        }
        onCommit()
      }}
      onPointerCancel={() => {
        if (dragRef.current) {
          dragRef.current = null
          onCommit()
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowUp" || event.key === "ArrowRight") {
          event.preventDefault()
          onChange(Math.min(100, value + 5))
          onCommit()
        } else if (event.key === "ArrowDown" || event.key === "ArrowLeft") {
          event.preventDefault()
          onChange(Math.max(0, value - 5))
          onCommit()
        }
      }}
    >
      <svg viewBox="0 0 240 240" className={cn("size-full", tint)} aria-hidden="true">
        <StyleRing category={category} />
        <circle cx={CENTER} cy={CENTER} r={66} fill="#0e1012" />
        <line
          x1={round(px1)}
          y1={round(py1)}
          x2={round(px2)}
          y2={round(py2)}
          stroke="#ffffff"
          strokeWidth={3}
          strokeLinecap="round"
        />
      </svg>
      {showStage ? (
        <span className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-0.5">
          <span className="text-[16px] font-medium leading-5 text-fg tabular">{midiNoteLabel(status?.detectedMidi)}</span>
          <span className="text-[11px] leading-3 text-fg-3 tabular">→ {midiNoteLabel(status?.targetMidi)}</span>
        </span>
      ) : null}
    </div>
  )
}

// --- Sheet ------------------------------------------------------------------

export function MobileAutoPitchSheet({ onClose }: { onClose: () => void }) {
  const { doc, ui, dispatch, updateUi, engine } = useStudio()
  const snapshot = useAutoPitch(engine)
  const track = doc.tracks.find((candidate) => candidate.id === doc.selectedTrackId) ?? doc.tracks[0]
  const settings = track?.autopitch
  const [category, setCategory] = useState<AutoPitchCategoryId>(() =>
    settings ? AUTOPITCH_PRESETS[settings.preset].category : "essentials",
  )
  const [scaleOpen, setScaleOpen] = useState(false)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [onClose])

  if (!track || !settings) return null

  const title = track.name || (track.kind === "voice" ? "Voice/Audio" : "Track")
  const tint = CATEGORIES.find((entry) => entry.id === category)?.tint ?? "text-blue"
  const presetIds = PRESETS_BY_CATEGORY[category]

  const patch = (value: Partial<AutoPitchSettings>, mergeKey?: string) =>
    dispatch({ type: "SET_TRACK_AUTOPITCH", id: track.id, patch: value, mergeKey })

  const engage = () => {
    if (!settings.enabled) patch({ enabled: true, bypass: false })
    engine.setLiveEnabled(true)
    void engine.acquireMic()
  }

  return (
    <div className="absolute inset-0 z-40 flex flex-col bg-ink">
      <div className="flex shrink-0 items-center gap-2 px-3 pt-2.5">
        <MobileIconTrackMic size={20} className="shrink-0 text-accent" />
        <span className="min-w-0 flex-1 truncate text-[15px] font-semibold leading-5 text-fg">{title}</span>

        <div className="relative shrink-0">
          <button
            type="button"
            aria-haspopup="listbox"
            aria-expanded={scaleOpen}
            title="Select key and scale"
            onClick={() => {
              engage()
              setScaleOpen((open) => !open)
            }}
            className="flex h-8 items-center gap-1 rounded-full bg-panel-2 px-3 text-[12px] font-medium text-fg"
          >
            {keyLabel(doc.keyRoot, doc.scale)}
            <IconChevronDown size={14} className="shrink-0 text-fg-2" />
          </button>
          {scaleOpen ? (
            <>
              <button
                type="button"
                tabIndex={-1}
                aria-label="Close key list"
                className="fixed inset-0 z-40 cursor-default"
                onClick={() => setScaleOpen(false)}
              />
              <div
                role="listbox"
                aria-label="Scale"
                className="absolute right-0 top-full z-50 mt-1 w-40 rounded-lg border border-line-2 bg-elev p-1 shadow-xl"
              >
                {AUTOPITCH_SCALES.map((scaleName) => {
                  const active = scaleName === doc.scale
                  return (
                    <button
                      key={scaleName}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => {
                        setScaleOpen(false)
                        dispatch({ type: "SET_SCALE", scale: scaleName })
                      }}
                      className={cn(
                        "flex h-9 w-full items-center justify-between rounded-md px-2 text-left text-[13px] transition-colors",
                        active ? "bg-elev-2 text-fg" : "text-fg-2 hover:bg-elev-2 hover:text-fg",
                      )}
                    >
                      {scaleName}
                      {active ? <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" /> : null}
                    </button>
                  )
                })}
              </div>
            </>
          ) : null}
        </div>

        <button
          type="button"
          aria-label="Advanced settings"
          aria-pressed={ui.autoPitchAdvanced}
          title="Advanced settings"
          onClick={() => {
            engage()
            updateUi({ autoPitchAdvanced: !ui.autoPitchAdvanced })
          }}
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-full active:bg-white/10",
            ui.autoPitchAdvanced ? "bg-panel-2 text-fg" : "text-fg-2",
          )}
        >
          <IconSliders size={18} />
        </button>

        <button
          type="button"
          aria-label="Close AutoPitch"
          title="Close"
          onClick={onClose}
          className="flex size-9 shrink-0 items-center justify-center rounded-full text-fg active:bg-white/10"
        >
          <IconX size={18} />
        </button>
      </div>

      {ui.autoPitchAdvanced ? (
        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
          <AutoPitchPanel settings={settings} snapshot={snapshot} />
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <div className="flex flex-col items-center pt-1.5">
            <AutoPitchDial
              category={category}
              tint={tint}
              value={settings.amount}
              onChange={(amount) => patch({ amount }, `ap-amount-${track.id}`)}
              onCommit={() => dispatch({ type: "END_MERGE" })}
              snapshot={snapshot}
            />
            <span className="mt-1 text-[13px] text-fg-2">{amountLabel(settings.amount)}</span>
          </div>

          <div className="mt-3 px-3">
            <div
              role="tablist"
              aria-label="AutoPitch category"
              className="flex items-center gap-1 rounded-full bg-panel-2 p-1"
            >
              {CATEGORIES.map((entry) => {
                const active = entry.id === category
                return (
                  <button
                    key={entry.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setCategory(entry.id)}
                    className={cn(
                      "h-8 flex-1 rounded-full text-[12px] font-medium transition-colors",
                      active ? cn("bg-elev", entry.tint) : "text-fg-3",
                    )}
                  >
                    {entry.label}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="mt-3 flex gap-2 overflow-x-auto px-3 pb-2.5">
            {presetIds.map((id) => {
              const def = AUTOPITCH_PRESETS[id]
              const Icon = PRESET_ICON[id]
              const active = settings.preset === id
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  title={def.label}
                  onClick={() => {
                    engage()
                    patch({
                      preset: id,
                      amount: def.amount,
                      speed: def.speed,
                      humanize: def.humanize,
                      formantPreserved: def.formantPreserved,
                      dryWet: def.dryWet,
                    })
                  }}
                  className="flex w-[68px] shrink-0 flex-col items-center gap-1.5"
                >
                  <span
                    className={cn(
                      "relative flex size-14 items-center justify-center rounded-full transition-colors",
                      active ? "bg-white text-[#0f1113]" : "bg-panel-2 text-fg",
                    )}
                  >
                    <Icon size={26} />
                    {def.premium ? (
                      <IconCrown size={12} className="absolute right-0 top-0 text-amber" />
                    ) : null}
                  </span>
                  <span className={cn("max-w-full truncate text-[11px] leading-3", active ? "text-fg" : "text-fg-2")}>
                    {def.label}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="mt-auto px-3 pb-3 pt-1">
            <button
              type="button"
              onClick={engage}
              className={cn(
                "h-11 w-full rounded-full text-[14px] font-semibold transition-colors",
                settings.enabled ? "bg-panel-2 text-fg" : "bg-brand text-white",
              )}
            >
              {settings.enabled ? "AutoPitch is on" : "Turn on AutoPitch"}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
