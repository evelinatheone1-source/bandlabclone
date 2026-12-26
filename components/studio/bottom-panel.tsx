"use client"

import { useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react"
import { cn } from "@/lib/utils"
import {
  IconChevronDown,
  IconCrown,
  IconHeadphones,
  IconMic,
  IconPresetBigHarmony,
  IconPresetChip,
  IconPresetClassic,
  IconPresetDuet,
  IconPresetNatural,
  IconPresetThird,
  IconSliders,
  IconX,
} from "./icons"
import { useStudio } from "./studio-context"
import {
  BLACK_KEYS,
  KEY_NAMES,
  WHITE_KEYS,
  clamp,
  dbToPercent,
  formatBarsBeats,
  formatDb,
  percentToDb,
  scalePitches,
  type Track,
} from "./studio-state"
import { Knob, Switch, VerticalSlider } from "./ui"
import { AutoPitchPanel } from "./AutoPitchPanel"
import { useAutoPitch } from "./use-auto-pitch"
import { AUTOPITCH_SCALES, midiNoteLabel } from "@/src/audio/autopitch/scaleUtils"
import { AUTOPITCH_PRESETS, type AutoPitchSettings } from "@/src/audio/autopitch/types"

const CARD_STYLE =
  "relative flex h-[278px] w-[762px] max-w-full flex-col rounded-lg border border-[rgba(126,137,153,0.2)] bg-panel"
const DROPDOWN_STYLE =
  "mt-1 flex h-8 w-full items-center justify-between rounded-lg bg-elev px-3 text-left text-[14px] text-fg transition-colors hover:bg-elev-2"

const PRESETS = [
  { id: "classic", label: "Classic", Icon: IconPresetClassic, premium: false },
  { id: "duet", label: "Duet", Icon: IconPresetDuet, premium: false },
  { id: "big-harmony", label: "Big Harmony", Icon: IconPresetBigHarmony, premium: false },
  { id: "natural", label: "Natural", Icon: IconPresetNatural, premium: true },
  { id: "third", label: "Third", Icon: IconPresetThird, premium: true },
  { id: "chip", label: "Chip", Icon: IconPresetChip, premium: true },
] as const

function InputColumn() {
  const { ui, updateUi, engine } = useStudio()
  const snapshot = useAutoPitch(engine)
  const [devicesOpen, setDevicesOpen] = useState(false)
  const devices = snapshot.devices
  const selected = devices.find((device) => device.deviceId === snapshot.selectedDeviceId) ?? devices[0]
  const deviceLabel = selected?.label ?? "No Device"
  const hasDevice = Boolean(selected)
  const inputDb = snapshot.micActive ? (snapshot.status?.inputPeakDb ?? -100) : -100
  const level = Math.max(0, Math.min(100, ((Math.max(-60, inputDb) + 60) / 60) * 100))

  return (
    <div className="flex w-[280px] shrink-0 flex-col p-3">
      <span className="text-[14px] leading-5 text-fg">Input</span>
      <div className="mt-2 flex flex-col gap-2">
        <div className="relative">
          <button
            type="button"
            title="Select an audio device"
            aria-haspopup="listbox"
            aria-expanded={devicesOpen}
            onClick={() => {
              engine.acquireMic()
              void engine.refreshDevices()
              setDevicesOpen((open) => !open)
            }}
            className={cn(DROPDOWN_STYLE, hasDevice ? "text-fg" : "text-fg-4")}
          >
            <span className="truncate">{deviceLabel}</span>
            <IconChevronDown size={16} className="shrink-0" />
          </button>
          {devicesOpen ? (
            <>
              <button
                type="button"
                tabIndex={-1}
                aria-label="Close input device list"
                className="fixed inset-0 z-40 cursor-default"
                onClick={() => setDevicesOpen(false)}
              />
              <div
                role="listbox"
                aria-label="Audio input devices"
                className="absolute left-0 right-0 top-full z-50 mt-1 max-h-48 overflow-y-auto rounded-lg border border-line-2 bg-elev p-1 shadow-xl"
              >
                {devices.length === 0 ? (
                  <span className="block px-2 py-1.5 text-[13px] text-fg-3">
                    No devices yet — allow microphone access
                  </span>
                ) : (
                  devices.map((device) => {
                    const active = selected?.deviceId === device.deviceId
                    return (
                      <button
                        key={device.deviceId}
                        type="button"
                        role="option"
                        aria-selected={active}
                        onClick={() => {
                          setDevicesOpen(false)
                          void engine.setDevice(device.deviceId)
                        }}
                        className={cn(
                          "flex h-8 w-full items-center rounded-md px-2 text-left text-[13px] transition-colors",
                          active ? "bg-elev-2 text-fg" : "text-fg-2 hover:bg-elev-2 hover:text-fg",
                        )}
                      >
                        <span className="truncate">{device.label}</span>
                      </button>
                    )
                  })
                )}
              </div>
            </>
          ) : null}
        </div>
        <button type="button" title="Select Channel" className={DROPDOWN_STYLE + " text-fg-4"}>
          <span className="truncate">Channel 1</span>
          <IconChevronDown size={16} className="shrink-0 text-fg-4" />
        </button>
      </div>
      <div className="mt-4 flex items-center justify-between gap-3">
        <span className="text-[14px] text-fg">Input Level</span>
        <button
          type="button"
          aria-pressed={ui.monitoring}
          onClick={() => {
            const next = !ui.monitoring
            updateUi({ monitoring: next })
            engine.setMonitoring(next)
          }}
          className={cn(
            "flex h-8 items-center gap-2 rounded-full px-3 text-[14px] font-medium transition-colors",
            ui.monitoring ? "bg-elev-3 text-fg" : "bg-elev-2 text-fg hover:bg-elev-3",
          )}
        >
          <IconHeadphones size={16} />
          Monitoring
        </button>
      </div>
      <div
        className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-elev-2"
        role="meter"
        aria-label="Input level"
        aria-valuemin={-60}
        aria-valuemax={0}
        aria-valuenow={Math.round(Math.max(-60, inputDb))}
      >
        <div
          className="h-full rounded-full bg-accent transition-[width] duration-75"
          style={{ width: `${level}%` }}
        />
      </div>
    </div>
  )
}

function AmountKnob({
  value,
  onChange,
  onCommit,
}: {
  value: number
  onChange: (value: number) => void
  onCommit: () => void
}) {
  const { engine } = useStudio()
  const snapshot = useAutoPitch(engine)
  const dragRef = useRef<{ startY: number; startValue: number } | null>(null)
  const tickCount = 40
  const angleRad = ((-135 + (value / 100) * 270) * Math.PI) / 180
  const label = value >= 90 ? "Heaviest" : value >= 65 ? "Heavy" : value >= 35 ? "Medium" : "Light"
  const status = snapshot.status
  const showStage = snapshot.micActive || snapshot.processing

  return (
    <div className="flex w-[240px] shrink-0 flex-col items-center gap-2 pt-4">
      <div
        role="slider"
        tabIndex={0}
        aria-label="AutoPitch Amount"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        aria-valuetext={`${value}% · ${label}`}
        className="relative size-[140px] touch-none select-none"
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
        <svg viewBox="0 0 140 140" className="size-full" aria-hidden="true">
          <circle cx="70" cy="70" r="55" fill="#0e1012" />
          {Array.from({ length: tickCount + 1 }, (_, index) => {
            const a = ((-135 + (index / tickCount) * 270) * Math.PI) / 180
            const sin = Math.sin(a)
            const cos = Math.cos(a)
            return (
              <line
                key={index}
                x1={Number((70 + sin * 59).toFixed(2))}
                y1={Number((70 - cos * 59).toFixed(2))}
                x2={Number((70 + sin * 66).toFixed(2))}
                y2={Number((70 - cos * 66).toFixed(2))}
                stroke="currentColor"
                strokeWidth={1.5}
                strokeLinecap="round"
                className="text-fg-3"
              />
            )
          })}
          <line
            x1={Number((70 + Math.sin(angleRad) * 32).toFixed(2))}
            y1={Number((70 - Math.cos(angleRad) * 32).toFixed(2))}
            x2={Number((70 + Math.sin(angleRad) * 49).toFixed(2))}
            y2={Number((70 - Math.cos(angleRad) * 49).toFixed(2))}
            stroke="#ffffff"
            strokeWidth={2}
            strokeLinecap="round"
          />
        </svg>
        {showStage ? (
          <span className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-0.5 pt-1">
            <span className="text-[14px] font-medium leading-4 text-fg tabular">
              {midiNoteLabel(status?.detectedMidi)}
            </span>
            <span className="text-[10px] leading-3 text-fg-3 tabular">
              → {midiNoteLabel(status?.targetMidi)}
            </span>
          </span>
        ) : null}
      </div>
      <span className="text-[14px] leading-5 text-fg-2">{label}</span>
    </div>
  )
}

function KeySelector() {
  const { doc, dispatch } = useStudio()
  const inScale = useMemo(() => scalePitches(doc.keyRoot, doc.scale), [doc.keyRoot, doc.scale])

  const keyClass = (pitch: number, black: boolean) => {
    const active = pitch === doc.keyRoot
    const scaleTone = inScale.has(pitch)
    return cn(
      "flex size-[30px] items-center justify-center rounded border text-[12px] leading-none transition-colors",
      black ? "bg-elev" : "bg-transparent",
      active
        ? "border-accent bg-accent/25 text-fg"
        : scaleTone
          ? "border-[#3a4048] text-fg-2 hover:border-fg-3 hover:text-fg"
          : "border-[#3a4048] text-fg-4 hover:text-fg-2",
    )
  }

  return (
    <div className="mt-5 w-[248px] select-none">
      <div className="grid grid-cols-7 gap-[6px]">
        {Array.from({ length: 7 }, (_, slot) => {
          const key = BLACK_KEYS.find((candidate) => candidate.slot === slot)
          return key ? (
            <button
              key={slot}
              type="button"
              aria-label={`${key.top} / ${key.bottom}`}
              aria-pressed={doc.keyRoot === key.pitch}
              onClick={() => dispatch({ type: "SET_KEY", root: key.pitch })}
              className={keyClass(key.pitch, true)}
            >
              <span className="flex flex-col items-center text-[10px] leading-[11px]">
                <span>{key.top}</span>
                <span>{key.bottom}</span>
              </span>
            </button>
          ) : (
            <span key={slot} aria-hidden="true" />
          )
        })}
      </div>
      <div className="mt-2.5 grid grid-cols-7 gap-[6px]">
        {WHITE_KEYS.map((key) => (
          <button
            key={key.name}
            type="button"
            aria-label={key.name}
            aria-pressed={doc.keyRoot === key.pitch}
            onClick={() => dispatch({ type: "SET_KEY", root: key.pitch })}
            className={keyClass(key.pitch, false)}
          >
            {key.name}
          </button>
        ))}
      </div>
    </div>
  )
}

function AutoPitchCard() {
  const { doc, dispatch, ui, updateUi, engine, showNotice } = useStudio()
  const snapshot = useAutoPitch(engine)
  const [scaleOpen, setScaleOpen] = useState(false)
  const track = doc.tracks.find((candidate) => candidate.id === doc.selectedTrackId) ?? doc.tracks[0]
  const settings = track?.autopitch
  const enabled = settings?.enabled ?? false
  const detecting = snapshot.detectingKey
  const errorMessage = snapshot.micError ?? snapshot.error

  if (!track || !settings) return <div className={CARD_STYLE} />

  const patch = (value: Partial<AutoPitchSettings>, mergeKey?: string) =>
    dispatch({ type: "SET_TRACK_AUTOPITCH", id: track.id, patch: value, mergeKey })

  return (
    <div className={CARD_STYLE}>
      <div className="relative flex h-12 shrink-0 items-center justify-between px-3 py-2.5">
        <Switch
          checked={enabled}
          onChange={(checked) => {
            patch({ enabled: checked, ...(checked ? { bypass: false } : {}) })
            if (checked) {
              engine.setLiveEnabled(true)
              engine.acquireMic()
            } else {
              engine.setLiveEnabled(false)
            }
          }}
          label="Enable AutoPitch"
        />
        <span className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-[14px] font-medium text-fg">
          AutoPitch™
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={detecting}
            aria-busy={detecting}
            title={detecting ? "Listening to the microphone…" : "Detect the project key from the microphone"}
            onClick={() => {
              if (detecting) return
              engine.setLiveEnabled(true)
              engine.acquireMic()
              void engine.detectKey().then((result) => {
                if (result) {
                  dispatch({ type: "SET_KEY", root: result.root })
                  dispatch({ type: "SET_SCALE", scale: result.scale })
                  showNotice(`Detected key: ${KEY_NAMES[result.root]} ${result.scale}`)
                } else {
                  showNotice("Could not detect a key. Sing or play a few notes and try again.")
                }
              })
            }}
            className="flex h-6 items-center rounded-full bg-elev-2 px-2.5 text-[12px] font-medium text-fg transition-colors hover:bg-elev-3 disabled:cursor-default disabled:text-fg-2"
          >
            {detecting ? `Listening… ${Math.round(snapshot.detectProgress * 100)}%` : "AutoDetect Key"}
          </button>
          <button
            type="button"
            aria-label="Advanced Settings"
            aria-pressed={ui.autoPitchAdvanced}
            title="Advanced Settings"
            onClick={() => updateUi({ autoPitchAdvanced: !ui.autoPitchAdvanced })}
            className={cn(
              "relative flex size-6 items-center justify-center rounded-full text-fg transition-colors",
              ui.autoPitchAdvanced ? "bg-elev-3" : "bg-elev-2 hover:bg-elev-3",
            )}
          >
            <IconSliders size={14} />
            <span aria-hidden="true" className="absolute right-0 top-0 size-2 rounded-full bg-blue" />
          </button>
        </div>
      </div>

      {ui.autoPitchAdvanced ? (
        <AutoPitchPanel settings={settings} snapshot={snapshot} />
      ) : (
      <div
        className={cn(
          "flex min-h-0 flex-1 items-start justify-between px-5 pb-5 pt-5",
          !enabled && "pointer-events-none opacity-45",
        )}
      >
        <div className="flex w-[240px] shrink-0 flex-col items-center">
          <div className="w-[170px]">
            <span className="block text-[14px] text-fg-2">Category</span>
            <button type="button" className={DROPDOWN_STYLE}>
              Essentials
              <IconChevronDown size={16} className="shrink-0" />
            </button>
          </div>
          <div className="mt-3.5 grid w-[240px] grid-cols-3 gap-1.5">
            {PRESETS.map((preset) => {
              const active = settings.preset === preset.id
              const config = AUTOPITCH_PRESETS[preset.id]
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={active}
                  title={`${preset.label}: ${config.amount}% amount · ${config.speed}% speed · ${config.humanize}% humanize`}
                  onClick={() =>
                    patch({
                      preset: preset.id,
                      amount: config.amount,
                      speed: config.speed,
                      humanize: config.humanize,
                      formantPreserved: config.formantPreserved,
                      dryWet: config.dryWet,
                    })
                  }
                  className={cn(
                    "relative flex h-[45px] items-center justify-center rounded-md bg-elev text-[10px] font-medium leading-none transition-colors",
                    active ? "text-fg ring-1 ring-inset ring-line-2" : "text-fg-3 hover:bg-elev-2 hover:text-fg-2",
                  )}
                >
                  <span className="flex flex-col items-center gap-1">
                    <preset.Icon size={24} />
                    {preset.label}
                  </span>
                  {preset.premium ? (
                    <IconCrown size={10} className="absolute right-1 top-1 text-fg-3" />
                  ) : null}
                </button>
              )
            })}
          </div>
        </div>

        <AmountKnob
          value={settings.amount}
          onChange={(amount) => patch({ amount }, `ap-amount-${track.id}`)}
          onCommit={() => dispatch({ type: "END_MERGE" })}
        />

        <div className="flex w-[240px] shrink-0 flex-col items-center">
          <div className="w-[168px]">
            <span className="block text-[14px] text-fg-2">Scale</span>
            <div className="relative">
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={scaleOpen}
                title="Select Scale"
                onClick={() => setScaleOpen((open) => !open)}
                className={DROPDOWN_STYLE}
              >
                {doc.scale}
                <IconChevronDown size={16} className="shrink-0" />
              </button>
              {scaleOpen ? (
                <>
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label="Close scale list"
                    className="fixed inset-0 z-40 cursor-default"
                    onClick={() => setScaleOpen(false)}
                  />
                  <div
                    role="listbox"
                    aria-label="Scale"
                    className="absolute left-0 right-0 top-full z-50 mt-1 rounded-lg border border-line-2 bg-elev p-1 shadow-xl"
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
                            "flex h-8 w-full items-center justify-between rounded-md px-2 text-left text-[13px] transition-colors",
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
          </div>
          <KeySelector />
        </div>
      </div>
      )}

      {errorMessage ? (
        <div role="alert" className="pointer-events-none absolute inset-x-3 bottom-2 flex justify-center">
          <span className="max-w-full truncate rounded-full bg-elev-3 px-3 py-1 text-[12px] font-medium text-fg">
            {errorMessage}
          </span>
        </div>
      ) : null}
    </div>
  )
}

function EffectsCard({ track }: { track: Track }) {
  const { dispatch } = useStudio()
  return (
    <div className={CARD_STYLE}>
      <div className="flex h-12 shrink-0 items-center justify-center border-b border-line">
        <span className="text-[14px] font-medium text-fg">Effects</span>
      </div>
      <div className="flex flex-1 items-center justify-center gap-12">
        <Knob
          value={track.reverb}
          min={0}
          max={100}
          step={1}
          onChange={(reverb) =>
            dispatch({
              type: "SET_TRACK_REVERB",
              id: track.id,
              reverb,
              mergeKey: `reverb-${track.id}`,
            })
          }
          onCommit={() => dispatch({ type: "END_MERGE" })}
          format={(value) => `${Math.round(value)}%`}
          label="Reverb"
          ariaLabel={`${track.name || "Track"} reverb`}
        />
      </div>
    </div>
  )
}

function EditorCard() {
  const { doc, ui, dispatch } = useStudio()
  const track = doc.tracks.find((candidate) => candidate.id === doc.selectedTrackId) ?? doc.tracks[0]
  const region = track?.regions.find((candidate) => candidate.id === ui.selectedRegionId)

  return (
    <div className={CARD_STYLE}>
      <div className="flex h-12 shrink-0 items-center justify-center border-b border-line">
        <span className="text-[14px] font-medium text-fg">Editor</span>
      </div>
      {track && region ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4">
          <input
            type="text"
            aria-label="Region name"
            placeholder="Region name"
            value={region.name}
            onChange={(event) =>
              dispatch({
                type: "RENAME_REGION",
                trackId: track.id,
                regionId: region.id,
                name: event.target.value,
                mergeKey: `rename-${region.id}`,
              })
            }
            className="h-8 w-[240px] rounded-lg bg-elev px-3 text-center text-[14px] text-fg outline-none placeholder:text-fg-4 focus-visible:ring-1 focus-visible:ring-ring"
          />
          <div className="flex items-center gap-8 text-[14px] text-fg-2 tabular">
            <span>
              <span className="text-fg-3">Start </span>
              {formatBarsBeats(region.start)}
            </span>
            <span>
              <span className="text-fg-3">Length </span>
              {formatBarsBeats(region.length)}
            </span>
          </div>
        </div>
      ) : (
        <div className="flex flex-1 items-center justify-center text-[14px] text-fg-3">
          Select a region to edit
        </div>
      )}
    </div>
  )
}

function AuxColumn({ track }: { track: Track | undefined }) {
  const { dispatch } = useStudio()
  if (!track) return <div className="w-[148px] shrink-0" />

  return (
    <div className="flex w-[148px] shrink-0 flex-col items-center justify-between px-4 pb-5 pt-4">
      <VerticalSlider
        value={track.volumeDb}
        min={-60}
        max={6}
        step={0.1}
        toPercent={dbToPercent}
        fromPercent={percentToDb}
        onChange={(db) =>
          dispatch({
            type: "SET_TRACK_VOLUME",
            id: track.id,
            db,
            mergeKey: `aux-volume-${track.id}`,
          })
        }
        onCommit={() => dispatch({ type: "END_MERGE" })}
        formatValue={formatDb}
        label="Volume"
        ariaLabel="Volume"
      />
      <div className="flex items-center justify-center gap-8">
        <Knob
          value={track.pan}
          min={-100}
          max={100}
          step={5}
          onChange={(pan) =>
            dispatch({ type: "SET_TRACK_PAN", id: track.id, pan, mergeKey: `aux-pan-${track.id}` })
          }
          onCommit={() => dispatch({ type: "END_MERGE" })}
          format={(value) => String(Math.round(value))}
          label="Pan"
          ariaLabel="Pan"
        />
        <Knob
          value={track.reverb}
          min={0}
          max={100}
          step={1}
          onChange={(reverb) =>
            dispatch({
              type: "SET_TRACK_REVERB",
              id: track.id,
              reverb,
              mergeKey: `aux-reverb-${track.id}`,
            })
          }
          onCommit={() => dispatch({ type: "END_MERGE" })}
          format={(value) => `${Math.round(value)}%`}
          label="Reverb"
          ariaLabel="Reverb"
        />
      </div>
    </div>
  )
}

export function BottomPanel() {
  const { doc, ui, actions } = useStudio()
  const track =
    doc.tracks.find((candidate) => candidate.id === doc.selectedTrackId) ?? doc.tracks[0]

  return (
    <section aria-label="Track panel" className="flex h-[356px] shrink-0 flex-col bg-panel">
      <div className="flex h-12 shrink-0 items-center gap-3 px-3">
        <button
          type="button"
          aria-label="Close input panel"
          title="Close input panel"
          onClick={actions.closePanel}
          className="flex size-6 shrink-0 items-center justify-center rounded-full bg-elev-2 text-fg transition-colors hover:bg-elev-3"
        >
          <IconX size={14} />
        </button>
        <IconMic size={20} className="shrink-0 text-accent" />
        <span className="truncate text-[14px] font-medium text-fg">
          {track ? track.name || "Untitled track" : "No Track Selected"}
        </span>
      </div>

      <div className="flex min-h-0 flex-1">
        <InputColumn />
        <div className="flex min-w-0 flex-1 items-start justify-center pt-[15px] pb-3">
          {ui.bottomTab === "autopitch" ? (
            <AutoPitchCard />
          ) : ui.bottomTab === "effects" && track ? (
            <EffectsCard track={track} />
          ) : (
            <EditorCard />
          )}
        </div>
        <AuxColumn track={track} />
      </div>
    </section>
  )
}
