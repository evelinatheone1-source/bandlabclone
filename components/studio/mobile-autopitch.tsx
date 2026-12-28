"use client"

// Mobile AutoPitch sheet, traced from the BandLab iOS capture. It fills the
// content area between the studio header and the transport footer (which stay
// visible) and hosts the style dial, the category tabs and the style presets.

import { useRef, useState, type ComponentType, type PointerEvent as ReactPointerEvent } from "react"
import { cn } from "@/lib/utils"
import { useStudio } from "./studio-context"
import { clamp, keyLabel } from "./studio-state"
import { AUTOPITCH_SCALES } from "@/src/audio/autopitch/scaleUtils"
import {
  AUTOPITCH_PRESETS,
  type AutoPitchCategoryId,
  type AutoPitchPresetId,
  type AutoPitchSettings,
} from "@/src/audio/autopitch/types"
import {
  IconChevronDown,
  IconCrown,
  IconPresetAmped,
  IconPresetAppleX,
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
import { MobileIconTrackMic } from "./mobile-icons"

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

// --- Decorative style ring (one per category) ------------------------------

const RING_START = -158
const RING_SPAN = 316

function polar(radius: number, deg: number) {
  const rad = (deg * Math.PI) / 180
  return { x: 120 + radius * Math.sin(rad), y: 120 - radius * Math.cos(rad) }
}

const r2 = (value: number) => Number(value.toFixed(2))

function EssentialsRing() {
  const count = 46
  return (
    <>
      {Array.from({ length: count }, (_, index) => {
        const deg = RING_START + (index / (count - 1)) * RING_SPAN
        const a = polar(80, deg)
        const b = polar(92, deg)
        return (
          <line
            key={index}
            x1={r2(a.x)}
            y1={r2(a.y)}
            x2={r2(b.x)}
            y2={r2(b.y)}
            stroke="currentColor"
            strokeWidth={3.4}
            strokeLinecap="round"
          />
        )
      })}
    </>
  )
}

function HyperpopRing() {
  const count = 34
  return (
    <>
      {Array.from({ length: count }, (_, index) => {
        const t = index / (count - 1)
        const deg = RING_START + t * RING_SPAN
        const edge = Math.abs(t - 0.5) * 2
        const outerRadius = 88 + 24 * Math.pow(edge, 1.7)
        const a = polar(78, deg)
        const b = polar(outerRadius, deg)
        return (
          <line
            key={index}
            x1={r2(a.x)}
            y1={r2(a.y)}
            x2={r2(b.x)}
            y2={r2(b.y)}
            stroke="currentColor"
            strokeWidth={4}
            strokeLinecap="round"
          />
        )
      })}
    </>
  )
}

function SciFiRing() {
  const steps = 150
  const points: string[] = []
  for (let index = 0; index <= steps; index += 1) {
    const t = index / steps
    const deg = RING_START + t * RING_SPAN
    const radius = 88 + 8 * Math.sin(t * Math.PI * 22)
    const point = polar(radius, deg)
    points.push(`${r2(point.x)} ${r2(point.y)}`)
  }
  return (
    <polyline
      points={points.join(" ")}
      fill="none"
      stroke="currentColor"
      strokeWidth={4.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  )
}

function flamePath(deg: number, baseRadius: number, length: number, halfDeg: number) {
  const p1 = polar(baseRadius, deg - halfDeg)
  const p2 = polar(baseRadius, deg + halfDeg)
  const tip = polar(baseRadius + length, deg + halfDeg * 0.25)
  const c1 = polar(baseRadius + length * 0.6, deg - halfDeg * 0.5)
  const c2 = polar(baseRadius + length * 0.55, deg + halfDeg * 0.95)
  return `M ${r2(p1.x)} ${r2(p1.y)} C ${r2(c1.x)} ${r2(c1.y)} ${r2(tip.x)} ${r2(tip.y)} ${r2(tip.x)} ${r2(tip.y)} C ${r2(c2.x)} ${r2(c2.y)} ${r2(p2.x)} ${r2(p2.y)} ${r2(p2.x)} ${r2(p2.y)} Z`
}

function HipHopRing() {
  const start = polar(86, -150)
  const end = polar(86, 150)
  const ember1 = polar(112, 64)
  const ember2 = polar(120, 82)
  return (
    <>
      <path
        d={`M ${r2(start.x)} ${r2(start.y)} A 86 86 0 1 1 ${r2(end.x)} ${r2(end.y)}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={6}
        strokeLinecap="round"
      />
      <path d={flamePath(26, 88, 34, 9)} fill="currentColor" />
      <path d={flamePath(52, 88, 24, 8)} fill="currentColor" />
      <path d={flamePath(78, 88, 15, 7)} fill="currentColor" />
      <circle cx={r2(ember1.x)} cy={r2(ember1.y)} r={4} fill="currentColor" />
      <circle cx={r2(ember2.x)} cy={r2(ember2.y)} r={2.6} fill="currentColor" />
    </>
  )
}

function StyleRing({ category, className }: { category: AutoPitchCategoryId; className?: string }) {
  return (
    <svg viewBox="0 0 240 240" className={className} aria-hidden="true">
      {category === "essentials" ? (
        <EssentialsRing />
      ) : category === "hip-hop" ? (
        <HipHopRing />
      ) : category === "hyperpop" ? (
        <HyperpopRing />
      ) : (
        <SciFiRing />
      )}
    </svg>
  )
}

// --- The dial --------------------------------------------------------------

function AutoPitchDial({
  value,
  category,
  tint,
  onChange,
  onCommit,
  onEngage,
}: {
  value: number
  category: AutoPitchCategoryId
  tint: string
  onChange: (value: number) => void
  onCommit: () => void
  onEngage: () => void
}) {
  const dragRef = useRef<{ startY: number; startValue: number } | null>(null)
  const angleRad = ((-135 + (value / 100) * 270) * Math.PI) / 180
  const point = (radius: number) => ({
    x: 120 + Math.sin(angleRad) * radius,
    y: 120 - Math.cos(angleRad) * radius,
  })
  const inner = point(30)
  const outer = point(50)

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label="AutoPitch amount"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      className={cn("relative aspect-square w-[min(232px,62vw)] touch-none select-none", tint)}
      style={{ cursor: "ns-resize" }}
      onPointerDown={(event: ReactPointerEvent<HTMLDivElement>) => {
        event.preventDefault()
        event.currentTarget.setPointerCapture(event.pointerId)
        dragRef.current = { startY: event.clientY, startValue: value }
        onEngage()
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
      <StyleRing category={category} className="absolute inset-0 size-full" />
      <svg viewBox="0 0 240 240" className="absolute inset-0 size-full" aria-hidden="true">
        <circle cx={120} cy={120} r={66} fill="#0e1012" />
        <line
          x1={r2(inner.x)}
          y1={r2(inner.y)}
          x2={r2(outer.x)}
          y2={r2(outer.y)}
          stroke="#ffffff"
          strokeWidth={3}
          strokeLinecap="round"
        />
      </svg>
    </div>
  )
}

// --- The sheet -------------------------------------------------------------

export function MobileAutoPitchSheet({ onClose }: { onClose: () => void }) {
  const { doc, dispatch, ui, updateUi, engine } = useStudio()
  const track = doc.tracks.find((candidate) => candidate.id === doc.selectedTrackId) ?? doc.tracks[0]
  const settings = track?.autopitch
  const [category, setCategory] = useState<AutoPitchCategoryId>(() =>
    settings ? AUTOPITCH_PRESETS[settings.preset].category : "essentials",
  )
  const [scaleOpen, setScaleOpen] = useState(false)

  if (!track || !settings) return null

  const patch = (value: Partial<AutoPitchSettings>, mergeKey?: string) =>
    dispatch({ type: "SET_TRACK_AUTOPITCH", id: track.id, patch: value, mergeKey })

  const engage = () => {
    if (!settings.enabled) patch({ enabled: true, bypass: false })
    engine.setLiveEnabled(true)
    engine.acquireMic()
  }

  const tint = CATEGORIES.find((item) => item.id === category)?.tint ?? "text-fg"
  const title = track.name || (track.kind === "voice" ? "Voice/Audio" : "Track")
  const label =
    settings.amount >= 90 ? "Heaviest" : settings.amount >= 65 ? "Heavy" : settings.amount >= 35 ? "Medium" : "Light"

  return (
    <div className="absolute inset-0 z-40 flex flex-col bg-ink">
      <div className="flex shrink-0 justify-center pt-2.5">
        <span aria-hidden="true" className="h-1 w-10 rounded-full bg-white/40" />
      </div>

      <div className="flex shrink-0 items-center gap-2.5 px-4 pt-2">
        <MobileIconTrackMic size={22} className="shrink-0 text-accent" />
        <span className="min-w-0 flex-1 truncate text-[16px] leading-5 font-semibold text-fg">{title}</span>

        <div className="relative shrink-0">
          <button
            type="button"
            aria-haspopup="listbox"
            aria-expanded={scaleOpen}
            title="Key and scale"
            onClick={() => setScaleOpen((open) => !open)}
            className="flex h-9 items-center gap-1 rounded-full bg-panel-2 pl-3.5 pr-2.5 text-[13px] font-medium text-fg"
          >
            {keyLabel(doc.keyRoot, doc.scale)}
            <IconChevronDown size={15} className="text-fg-2" />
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
                className="absolute right-0 top-full z-50 mt-1 w-44 rounded-xl border border-line-2 bg-elev p-1 shadow-xl"
              >
                {AUTOPITCH_SCALES.map((name) => {
                  const active = name === doc.scale
                  return (
                    <button
                      key={name}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => {
                        setScaleOpen(false)
                        dispatch({ type: "SET_SCALE", scale: name })
                      }}
                      className={cn(
                        "flex h-9 w-full items-center justify-between rounded-lg px-3 text-left text-[13px] transition-colors",
                        active ? "bg-elev-2 text-fg" : "text-fg-2 active:bg-elev-2",
                      )}
                    >
                      {name}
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
          onClick={() => updateUi({ autoPitchAdvanced: !ui.autoPitchAdvanced })}
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-panel-2 text-fg active:bg-elev-3"
        >
          <IconSliders size={18} />
        </button>
        <button
          type="button"
          aria-label="Close AutoPitch"
          title="Close"
          onClick={onClose}
          className="flex size-9 shrink-0 items-center justify-center rounded-full text-fg-2 active:bg-white/10"
        >
          <IconX size={22} />
        </button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 px-4">
        <AutoPitchDial
          value={settings.amount}
          category={category}
          tint={tint}
          onChange={(amount) => patch({ amount }, `ap-amount-${track.id}`)}
          onCommit={() => dispatch({ type: "END_MERGE" })}
          onEngage={engage}
        />
        <span className="text-[20px] leading-6 font-normal text-fg-2">{label}</span>
      </div>

      <div className="shrink-0">
        <div className="flex gap-1 overflow-x-auto px-3 pb-2">
          {CATEGORIES.map((item) => {
            const active = item.id === category
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(item.id)}
                className={cn(
                  "shrink-0 rounded-full px-4 py-2 text-[15px] leading-5 font-semibold transition-colors",
                  active ? "bg-white text-[#0f1113]" : "text-fg-3",
                )}
              >
                {item.label}
              </button>
            )
          })}
        </div>

        <div className="flex gap-2 overflow-x-auto px-4 pb-4 pt-1">
          {PRESETS_BY_CATEGORY[category].map((id) => {
            const def = AUTOPITCH_PRESETS[id]
            const Icon = PRESET_ICON[id]
            const active = settings.preset === id
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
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
                className="flex w-[68px] shrink-0 flex-col items-center gap-2"
              >
                <span
                  className={cn(
                    "relative flex size-[52px] items-center justify-center rounded-full transition-colors",
                    active ? "bg-white text-[#0f1113]" : "bg-elev text-fg-2",
                  )}
                >
                  <Icon size={24} />
                  {def.premium ? (
                    <IconCrown size={13} className="absolute -right-0.5 -top-1.5 text-amber" />
                  ) : null}
                </span>
                <span
                  className={cn(
                    "text-center text-[12px] leading-4",
                    active ? "text-fg" : "text-fg-3",
                  )}
                >
                  {def.label}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
