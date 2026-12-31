"use client"

import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react"
import { cn } from "@/lib/utils"
import { useStudio } from "../studio-context"
import {
  BEATS_PER_BAR,
  clamp,
  formatBarsBeats,
  formatTime,
  mobilePxPerBeat,
  SHARP_NAMES,
  TRACK_COLORS,
} from "../studio-state"
import { LottiePlayer } from "../lottie-player"
import { IconChevronDown, IconCrown, IconX } from "../icons"
import { MobileIconMagnet, MobileIconSliders, MobileIconTrackMic } from "../mobile-icons"
import { AutoPitchGlyphIcon } from "./autopitch-icons"
import {
  AUTOPITCH_CATEGORIES,
  AUTOPITCH_PRESETS,
  autoPitchKeyLabel,
  autoPitchPreset,
  strengthLabel,
  type AutoPitchCategoryDef,
  type AutoPitchCategoryId,
  type AutoPitchPresetDef,
} from "./autopitch-presets"
import type { AutoPitchSettings } from "@/src/audio/autopitch/types"

const PLAYHEAD_ANCHOR_X = 200.8
const DIAL_SIZE = 216
const DIAL_CENTER = DIAL_SIZE / 2

const SCALE_OPTIONS = [
  { scale: "Major" as const, label: "maj" },
  { scale: "Minor" as const, label: "min" },
  { scale: "Harmonic Minor" as const, label: "harm min" },
  { scale: "Pentatonic" as const, label: "pent" },
]

/** Tick ring: 270° of radial dashes that light up with the strength, like the "Off" capture. */
function TickRing({ amount, accent }: { amount: number; accent: string }) {
  const ticks = 45
  return (
    <g>
      {Array.from({ length: ticks }, (_, index) => {
        const t = index / (ticks - 1)
        const angle = ((-135 + t * 270) * Math.PI) / 180
        const lit = amount > 0 && t <= amount / 100 + 0.001
        const outer = lit ? 102 : 96
        const inner = 85
        const sin = Math.sin(angle)
        const cos = Math.cos(angle)
        return (
          <line
            key={index}
            x1={Number((DIAL_CENTER + sin * inner).toFixed(2))}
            y1={Number((DIAL_CENTER - cos * inner).toFixed(2))}
            x2={Number((DIAL_CENTER + sin * outer).toFixed(2))}
            y2={Number((DIAL_CENTER - cos * outer).toFixed(2))}
            stroke={lit ? accent : "#2b3037"}
            strokeWidth={3.4}
            strokeLinecap="round"
          />
        )
      })}
    </g>
  )
}

/** Equaliser ring: a full circle of orange bars with a soft pulse (Hyperpop capture). */
function BarRing({ accent }: { accent: string }) {
  const bars = 44
  return (
    <g>
      {Array.from({ length: bars }, (_, index) => {
        const angle = ((index / bars) * 360 * Math.PI) / 180
        const wave = Math.abs(Math.sin(index * 0.62 + 0.8))
        const inner = 74
        const outer = inner + 8 + wave * 22
        const sin = Math.sin(angle)
        const cos = Math.cos(angle)
        return (
          <line
            key={index}
            className="ap-ring-bar"
            style={{ animationDelay: `${(index % 11) * -0.16}s` }}
            x1={Number((DIAL_CENTER + sin * inner).toFixed(2))}
            y1={Number((DIAL_CENTER - cos * inner).toFixed(2))}
            x2={Number((DIAL_CENTER + sin * outer).toFixed(2))}
            y2={Number((DIAL_CENTER - cos * outer).toFixed(2))}
            stroke={accent}
            strokeWidth={4.6}
            strokeLinecap="round"
          />
        )
      })}
    </g>
  )
}

/** Wavy neon ring (Sci-Fi capture). */
function WaveRing({ accent }: { accent: string }) {
  const path = useMemo(() => {
    const points: string[] = []
    const steps = 200
    for (let i = 0; i < steps; i++) {
      const t = (i / steps) * Math.PI * 2
      const radius = 88 + Math.sin(t * 12) * 4.6
      const x = DIAL_CENTER + Math.cos(t) * radius
      const y = DIAL_CENTER + Math.sin(t) * radius
      points.push(`${i === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`)
    }
    return `${points.join(" ")} Z`
  }, [])
  return (
    <g className="ap-ring-spin">
      <path d={path} fill="none" stroke={accent} strokeWidth={4} strokeLinejoin="round" />
    </g>
  )
}

/** Fire ring: the red flame animation from Mastering tucked behind the dial. */
function FireRing({ accent }: { accent: string }) {
  const arcRadius = 92
  const start = (-60 * Math.PI) / 180
  const end = (185 * Math.PI) / 180
  const x1 = DIAL_CENTER + Math.cos(start) * arcRadius
  const y1 = DIAL_CENTER + Math.sin(start) * arcRadius
  const x2 = DIAL_CENTER + Math.cos(end) * arcRadius
  const y2 = DIAL_CENTER + Math.sin(end) * arcRadius
  return (
    <g>
      <path
        d={`M ${x1} ${y1} A ${arcRadius} ${arcRadius} 0 1 1 ${x2} ${y2}`}
        fill="none"
        stroke={accent}
        strokeWidth={12}
        strokeLinecap="round"
      />
    </g>
  )
}

function AutoPitchDial({
  amount,
  enabled,
  category,
  onAmountChange,
  onCommit,
}: {
  amount: number
  enabled: boolean
  category: AutoPitchCategoryDef
  onAmountChange: (amount: number) => void
  onCommit: () => void
}) {
  const dragRef = useRef<{ startY: number; startAmount: number } | null>(null)
  const shown = enabled ? amount : 0
  const needleAngle = -135 + (shown / 100) * 270
  const accent = category.accent

  const setFromClientY = (clientY: number) => {
    const drag = dragRef.current
    if (!drag) return
    const delta = ((drag.startY - clientY) / 170) * 100
    onAmountChange(Math.round(clamp(drag.startAmount + delta, 0, 100)))
  }

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label="AutoPitch strength"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={shown}
      aria-valuetext={`${strengthLabel(shown)} (${shown}%)`}
      className="relative shrink-0 touch-none outline-none focus-visible:ring-2 focus-visible:ring-white/60 select-none"
      style={{ width: DIAL_SIZE, height: DIAL_SIZE, cursor: "ns-resize" }}
      onPointerDown={(event: ReactPointerEvent<HTMLDivElement>) => {
        if (event.pointerType === "mouse" && event.button !== 0) return
        event.preventDefault()
        event.currentTarget.setPointerCapture(event.pointerId)
        dragRef.current = { startY: event.clientY, startAmount: shown }
      }}
      onPointerMove={(event) => {
        if (!dragRef.current) return
        setFromClientY(event.clientY)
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
          onAmountChange(Math.min(100, shown + 5))
          onCommit()
        } else if (event.key === "ArrowDown" || event.key === "ArrowLeft") {
          event.preventDefault()
          onAmountChange(Math.max(0, shown - 5))
          onCommit()
        }
      }}
    >
      {category.lottie ? (
        <LottiePlayer src={category.lottie} className="pointer-events-none absolute -inset-[6px]" />
      ) : null}
      <svg width={DIAL_SIZE} height={DIAL_SIZE} viewBox={`0 0 ${DIAL_SIZE} ${DIAL_SIZE}`} className="absolute inset-0" aria-hidden="true">
        {category.ring === "ticks" ? <TickRing amount={shown} accent={accent} /> : null}
        {category.ring === "bars" ? <BarRing accent={accent} /> : null}
        {category.ring === "wave" ? <WaveRing accent={accent} /> : null}
        {category.ring === "fire" && !category.lottie ? <FireRing accent={accent} /> : null}
      </svg>
      <div
        className="absolute top-1/2 left-1/2 size-[132px] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full"
        style={{ backgroundColor: "#2C3138" }}
      >
        <svg width={132} height={132} viewBox="0 0 132 132" aria-hidden="true">
          <g transform={`rotate(${needleAngle} 66 66)`}>
            <rect x="62.6" y="14" width="6.8" height="40" rx="3.4" fill="#fff" />
          </g>
        </svg>
      </div>
    </div>
  )
}

function OptionSlider({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
  onCommit,
}: {
  label: string
  value: number
  min: number
  max: number
  step: number
  display: string
  onChange: (value: number) => void
  onCommit: () => void
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="flex items-center justify-between text-[13px] leading-5">
        <span className="font-medium text-fg">{label}</span>
        <span className="text-fg-2 tabular-nums">{display}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        onPointerUp={onCommit}
        onKeyUp={onCommit}
        className="h-6 w-full accent-[#ffaf13]"
      />
    </label>
  )
}

export function MobileAutoPitch({ onClose }: { onClose: () => void }) {
  const { doc, ui, dispatch, updateUi } = useStudio()
  const track = doc.tracks.find((candidate) => candidate.id === doc.selectedTrackId) ?? doc.tracks[0]
  const color = track?.color ?? TRACK_COLORS[1]

  const selectedPreset: AutoPitchPresetDef | undefined = useMemo(() => {
    if (!track) return undefined
    const stored = autoPitchPreset(track.autopitchPresetId)
    if (stored) return stored
    return AUTOPITCH_PRESETS.find((preset) => preset.id === track.autopitch.preset) ?? AUTOPITCH_PRESETS[0]
  }, [track])

  const [categoryId, setCategoryId] = useState<AutoPitchCategoryId>(selectedPreset?.category ?? "essentials")
  const [keyOpen, setKeyOpen] = useState(false)
  const [optionsOpen, setOptionsOpen] = useState(false)

  useEffect(() => {
    if (selectedPreset) setCategoryId(selectedPreset.category)
  }, [selectedPreset])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [onClose])

  if (!track) return null

  const category = AUTOPITCH_CATEGORIES.find((item) => item.id === categoryId) ?? AUTOPITCH_CATEGORIES[0]
  const amount = track.autopitch.amount
  const enabled = track.autopitch.enabled && amount > 0
  const presetId = selectedPreset?.id ?? "classic"
  const presetsInCategory = AUTOPITCH_PRESETS.filter((preset) => preset.category === categoryId)
  const title = track.name || (track.kind === "voice" ? "Voice/Audio" : `Track ${doc.tracks.indexOf(track) + 1}`)

  const patch = (value: Partial<AutoPitchSettings>, mergeKey?: string) =>
    dispatch({ type: "SET_TRACK_AUTOPITCH", id: track.id, patch: value, mergeKey })

  const selectPreset = (preset: AutoPitchPresetDef) => {
    dispatch({
      type: "SET_TRACK_AUTOPITCH",
      id: track.id,
      patch: {
        enabled: true,
        preset: preset.base,
        amount: preset.amount,
        speed: preset.speed,
        humanize: preset.humanize,
        formantPreserved: preset.formantPreserved,
        dryWet: preset.dryWet,
      },
      mergeKey: `ap-preset-${track.id}`,
    })
    dispatch({ type: "SET_TRACK_AUTOPITCH_PRESET", id: track.id, presetId: preset.id })
  }

  const changeAmount = (next: number) => {
    patch(
      {
        amount: next,
        enabled: next > 0,
      },
      `ap-amount-${track.id}`,
    )
  }

  const commit = () => dispatch({ type: "END_MERGE" })

  // Ruler ticks around the current playhead, matching the timeline chrome above AutoPitch.
  const pxPerBeat = mobilePxPerBeat(doc.pxPerBeat)
  const barWidth = BEATS_PER_BAR * pxPerBeat
  const playheadPx = doc.playhead * pxPerBeat
  const visibleBars = useMemo(() => {
    const list: number[] = []
    const first = Math.max(0, Math.floor((playheadPx - PLAYHEAD_ANCHOR_X) / barWidth) - 1)
    const last = Math.min(doc.projectBars - 1, Math.ceil((playheadPx + 402 - PLAYHEAD_ANCHOR_X) / barWidth) + 1)
    for (let bar = first; bar <= last; bar++) list.push(bar)
    return list
  }, [barWidth, doc.projectBars, playheadPx])
  const timeMode = ui.timeMode === "time"
  const rawTime = formatTime((doc.playhead * 60) / doc.bpm)
  const timeText = timeMode ? rawTime : formatBarsBeats(doc.playhead)
  const timeMain = timeMode ? timeText.slice(0, -2) : timeText
  const timeTenths = timeMode ? timeText.slice(-2) : ""

  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-ink text-fg">
      <style>{`
        @keyframes ap-bar-pulse { 0%, 100% { opacity: 1; } 50% { opacity: .55; } }
        .ap-ring-bar { animation: ap-bar-pulse 1.1s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
        @keyframes ap-ring-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .ap-ring-spin { animation: ap-ring-spin 9s linear infinite; transform-origin: ${DIAL_CENTER}px ${DIAL_CENTER}px; }
        @media (prefers-reduced-motion: reduce) { .ap-ring-bar, .ap-ring-spin { animation: none; } }
      `}</style>

      {/* Ruler + timecode */}
      <div className="relative h-6 shrink-0 overflow-hidden">
        {visibleBars.map((bar) => {
          const x = PLAYHEAD_ANCHOR_X + bar * barWidth - playheadPx
          return (
            <span key={bar}>
              <span aria-hidden="true" className="absolute top-0 h-[22.7px] w-px bg-[#768293]" style={{ left: x }} />
              <span
                aria-hidden="true"
                className="absolute top-[1.5px] text-[10px] leading-none font-medium tracking-[0.02em] text-[#8b98ab] tabular-nums"
                style={{ left: x + 3.4 }}
              >
                {bar + 1}
              </span>
              {[1, 2, 3].map((beat) => (
                <span
                  key={beat}
                  aria-hidden="true"
                  className="absolute top-[18px] h-[4.7px] w-px bg-[#768293]/60"
                  style={{ left: x + beat * pxPerBeat }}
                />
              ))}
            </span>
          )
        })}
        <span aria-hidden="true" className="absolute top-0 left-0 z-10 h-6 w-14 bg-ink" />
        <button
          type="button"
          aria-label="Switch between time and bars"
          title="Time display"
          onClick={() => updateUi({ timeMode: ui.timeMode === "time" ? "beats" : "time" })}
          className="absolute top-0 left-0 z-20 flex h-6 w-[56px] items-center pl-[6.7px] text-left text-[12px] leading-none font-medium tracking-[0.01em] text-fg tabular-nums"
        >
          <span suppressHydrationWarning>{timeMain}</span>
          <span className="text-white/50" suppressHydrationWarning>
            {timeTenths}
          </span>
        </button>
        <button
          type="button"
          aria-label="Snap to grid"
          title="Snap to grid"
          aria-pressed={doc.snap}
          onClick={() => dispatch({ type: "TOGGLE_SNAP" })}
          className={cn(
            "absolute top-[2.3px] right-[4.3px] z-20 flex h-[19px] w-[31.7px] items-center justify-center rounded-full bg-panel-2 active:bg-white/20",
            doc.snap ? "text-fg" : "text-fg-3",
          )}
        >
          <MobileIconMagnet size={14.7} />
        </button>
      </div>

      {/* Playhead dot pinned to the centre column, as on the studio ruler. */}
      <div className="relative z-10 -mt-[5px] h-0">
        <span aria-hidden="true" className="absolute top-0 left-1/2 block size-[6.8px] -translate-x-1/2 rounded-full bg-white" />
      </div>

      {/* Track heading: colour mic + name, then key pill, settings and close. */}
      <div className="flex h-[48px] shrink-0 items-center gap-2 px-3">
        <span style={{ color }} aria-hidden="true">
          <MobileIconTrackMic size={22} />
        </span>
        <span className="min-w-0 truncate text-[15px] leading-5 font-semibold text-fg">{title}</span>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <div className="relative">
            <button
              type="button"
              aria-label="Project key"
              aria-expanded={keyOpen}
              title="Project key"
              onClick={() => {
                setKeyOpen((open) => !open)
                setOptionsOpen(false)
              }}
              className="flex h-8 items-center gap-1.5 rounded-full bg-panel-2 pr-2.5 pl-3 text-[14px] leading-none font-semibold text-fg active:bg-elev-3"
            >
              {autoPitchKeyLabel(doc.keyRoot, doc.scale)}
              <IconChevronDown size={14} />
            </button>
            {keyOpen ? (
              <div className="absolute top-10 right-0 z-50 w-[252px] rounded-2xl bg-panel p-3 shadow-[0_16px_40px_rgba(0,0,0,0.6)] ring-1 ring-white/10">
                <div className="grid grid-cols-6 gap-1.5">
                  {SHARP_NAMES.map((name, index) => (
                    <button
                      key={name}
                      type="button"
                      aria-pressed={doc.keyRoot === index}
                      onClick={() => dispatch({ type: "SET_KEY", root: index })}
                      className={cn(
                        "h-8 rounded-lg text-[13px] font-semibold",
                        doc.keyRoot === index ? "bg-white text-ink" : "bg-panel-2 text-fg active:bg-elev-3",
                      )}
                    >
                      {name}
                    </button>
                  ))}
                </div>
                <div className="mt-2 grid grid-cols-4 gap-1.5">
                  {SCALE_OPTIONS.map((option) => (
                    <button
                      key={option.scale}
                      type="button"
                      aria-pressed={doc.scale === option.scale}
                      onClick={() => dispatch({ type: "SET_SCALE", scale: option.scale })}
                      className={cn(
                        "h-8 rounded-lg text-[12px] font-semibold",
                        doc.scale === option.scale ? "bg-white text-ink" : "bg-panel-2 text-fg active:bg-elev-3",
                      )}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
          <div className="relative">
            <button
              type="button"
              aria-label="AutoPitch options"
              aria-expanded={optionsOpen}
              title="Options"
              onClick={() => {
                setOptionsOpen((open) => !open)
                setKeyOpen(false)
              }}
              className="flex size-8 items-center justify-center rounded-full bg-panel-2 text-fg active:bg-elev-3"
            >
              <MobileIconSliders size={17} />
            </button>
            {optionsOpen ? (
              <div className="absolute top-10 right-0 z-50 flex w-[270px] flex-col gap-3 rounded-2xl bg-panel p-4 shadow-[0_16px_40px_rgba(0,0,0,0.6)] ring-1 ring-white/10">
                <OptionSlider
                  label="Speed"
                  value={track.autopitch.speed}
                  min={0}
                  max={100}
                  step={1}
                  display={`${track.autopitch.speed}%`}
                  onChange={(speed) => patch({ speed }, `ap-speed-${track.id}`)}
                  onCommit={commit}
                />
                <OptionSlider
                  label="Humanize"
                  value={track.autopitch.humanize}
                  min={0}
                  max={100}
                  step={1}
                  display={`${track.autopitch.humanize}%`}
                  onChange={(humanize) => patch({ humanize }, `ap-humanize-${track.id}`)}
                  onCommit={commit}
                />
                <OptionSlider
                  label="Dry / Wet"
                  value={track.autopitch.dryWet}
                  min={0}
                  max={100}
                  step={1}
                  display={`${track.autopitch.dryWet}%`}
                  onChange={(dryWet) => patch({ dryWet }, `ap-wet-${track.id}`)}
                  onCommit={commit}
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-medium text-fg">Keep formants</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={track.autopitch.formantPreserved}
                    aria-label="Keep formants"
                    onClick={() => patch({ formantPreserved: !track.autopitch.formantPreserved })}
                    className={cn(
                      "relative h-6 w-11 shrink-0 rounded-full transition-colors",
                      track.autopitch.formantPreserved ? "bg-[#ffaf13]" : "bg-elev-3",
                    )}
                  >
                    <span
                      className={cn(
                        "absolute top-0.5 size-5 rounded-full bg-white shadow transition-transform",
                        track.autopitch.formantPreserved ? "translate-x-[22px]" : "translate-x-0.5",
                      )}
                    />
                  </button>
                </div>
              </div>
            ) : null}
          </div>
          <button
            type="button"
            aria-label="Close AutoPitch"
            title="Close"
            onClick={onClose}
            className="flex size-8 items-center justify-center rounded-full text-fg active:bg-white/10"
          >
            <IconX size={20} />
          </button>
        </div>
      </div>

      {/* Dial and strength word */}
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center pt-2">
        <AutoPitchDial
          amount={amount}
          enabled={enabled}
          category={category}
          onAmountChange={changeAmount}
          onCommit={commit}
        />
        <span className="mt-4 text-[17px] leading-6 font-normal text-[#98a1ab]">
          {enabled ? strengthLabel(amount) : "Off"}
        </span>
      </div>

      {/* Sound families and presets are only shown once AutoPitch is on, like the capture. */}
      {enabled ? (
        <div className="shrink-0 pb-2">
          <div
            role="tablist"
            aria-label="AutoPitch sound families"
            className="flex items-center justify-center gap-0.5 overflow-x-auto px-2 pt-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {AUTOPITCH_CATEGORIES.map((item) => {
              const active = item.id === categoryId
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategoryId(item.id)}
                  className={cn(
                    "h-9 shrink-0 rounded-[10px] px-3 text-[16px] leading-none font-medium whitespace-nowrap transition-colors",
                    active ? "bg-[#2c2f33] text-fg" : "text-[#8b919a] active:text-fg",
                  )}
                >
                  {item.label}
                </button>
              )
            })}
          </div>

          <div
            role="listbox"
            aria-label={`${category.label} presets`}
            className="flex gap-0 overflow-x-auto overscroll-contain px-[15px] pt-4 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {presetsInCategory.map((preset) => {
              const active = preset.id === presetId && enabled
              return (
                <button
                  key={preset.id}
                  type="button"
                  role="option"
                  aria-selected={active}
                  aria-label={`${preset.label}${preset.premium ? " (premium)" : ""}`}
                  onClick={() => selectPreset(preset)}
                  className="flex w-[64px] shrink-0 flex-col items-center gap-1.5 outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                >
                  <span className="relative flex size-[47px] items-center justify-center">
                    <span
                      className={cn(
                        "flex size-[47px] items-center justify-center rounded-full transition-colors",
                        active ? "bg-white text-[#101214]" : "bg-[#2a2d31] text-[#9aa0a8]",
                      )}
                    >
                      <AutoPitchGlyphIcon name={preset.glyph} size={23} strokeWidth={1.7} />
                    </span>
                    {preset.premium ? (
                      <span
                        aria-hidden="true"
                        className="absolute -top-[2px] -right-[1px] flex size-[15px] items-center justify-center rounded-full bg-[#f5b11a] text-[#0f1113]"
                      >
                        <IconCrown size={9} />
                      </span>
                    ) : null}
                  </span>
                  <span
                    className={cn(
                      "w-[74px] text-center text-[12px] leading-[15px] break-words",
                      active ? "text-fg" : "text-[#9aa0a8]",
                    )}
                  >
                    {preset.label}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      ) : (
        <div className="h-[132px] shrink-0" aria-hidden="true" />
      )}
    </div>
  )
}
