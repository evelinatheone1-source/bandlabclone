"use client"

import { useEffect } from "react"
import { cn } from "@/lib/utils"
import { AUTOPITCH_PRESETS, type AutoPitchPresetId } from "@/src/audio/autopitch/types"
import { useStudio } from "../studio-context"
import { formatDb, KEY_NAMES, MAX_DB, MIN_DB, TRACK_COLORS } from "../studio-state"

export type MobileSheetTab = "effects" | "autopitch" | "editor"

const TITLES: Record<MobileSheetTab, string> = {
  effects: "Effects",
  autopitch: "AutoPitch",
  editor: "Track settings",
}

function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-7 w-12 shrink-0 rounded-full transition-colors",
        checked ? "bg-green" : "bg-elev-3",
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 size-6 rounded-full bg-white shadow transition-transform",
          checked ? "translate-x-[22px]" : "translate-x-0.5",
        )}
      />
    </button>
  )
}

function SliderRow({
  label,
  value,
  display,
  min,
  max,
  step,
  onChange,
  disabled,
}: {
  label: string
  value: number
  display: string
  min: number
  max: number
  step: number
  onChange: (next: number) => void
  disabled?: boolean
}) {
  return (
    <label className={cn("flex flex-col gap-2", disabled && "opacity-40")}>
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
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-6 w-full accent-brand"
      />
    </label>
  )
}

export function MobileSheet({
  tab,
  onClose,
  onSwitchTab,
}: {
  tab: MobileSheetTab
  onClose: () => void
  onSwitchTab: (tab: MobileSheetTab) => void
}) {
  const { doc, dispatch, actions } = useStudio()
  const track = doc.tracks.find((candidate) => candidate.id === doc.selectedTrackId) ?? doc.tracks[0]

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [onClose])

  if (!track) return null
  const color = track.color ?? TRACK_COLORS[1]
  const name = track.name || (track.kind === "voice" ? "Voice/Audio" : "Track")

  return (
    <div className="fixed inset-0 z-[100] flex items-end bg-black/65" role="presentation" onClick={onClose}>
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="mobile-sheet-title"
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[76dvh] w-full flex-col rounded-t-[26px] bg-panel px-5 pb-[max(env(safe-area-inset-bottom),18px)] pt-3 shadow-[0_-16px_50px_rgba(0,0,0,0.5)]"
      >
        <div aria-hidden="true" className="mx-auto mb-3 h-1 w-12 shrink-0 rounded-full bg-fg-3" />
        <div className="mb-3 flex shrink-0 items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
            <h2 id="mobile-sheet-title" className="truncate text-[19px] leading-6 font-semibold text-fg">
              {TITLES[tab]}
              <span className="ml-1.5 text-[14px] font-medium text-fg-2">/ {name}</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-full bg-white/10 px-4 py-1.5 text-[13px] font-semibold text-fg active:bg-white/20"
          >
            Done
          </button>
        </div>

        <div className="-mx-1 min-h-0 flex-1 overflow-y-auto overscroll-contain px-1">
          {tab === "autopitch" ? (
            <div className="flex flex-col gap-5 pb-2">
              <div className="flex items-center justify-between gap-3 rounded-2xl bg-panel-2 px-4 py-3">
                <div className="flex flex-col">
                  <span className="text-[14px] leading-5 font-semibold text-fg">AutoPitch</span>
                  <span className="text-[12px] leading-4 text-fg-2">
                    Snap this vocal to {KEY_NAMES[doc.keyRoot]} {doc.scale}
                  </span>
                </div>
                <Switch
                  label="AutoPitch enabled"
                  checked={track.autopitch.enabled}
                  onChange={(enabled) =>
                    dispatch({ type: "SET_TRACK_AUTOPITCH", id: track.id, patch: { enabled }, mergeKey: `ap-enable-${track.id}` })
                  }
                />
              </div>

              <div>
                <p className="mb-2 text-[12px] leading-4 font-medium text-fg-2">Presets</p>
                <div className="grid grid-cols-3 gap-2">
                  {(Object.keys(AUTOPITCH_PRESETS) as AutoPitchPresetId[]).map((presetId) => {
                    const active = track.autopitch.preset === presetId
                    const preset = AUTOPITCH_PRESETS[presetId]
                    return (
                      <button
                        key={presetId}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          dispatch({
                            type: "SET_TRACK_AUTOPITCH",
                            id: track.id,
                            patch: {
                              preset: presetId,
                              amount: preset.amount,
                              speed: preset.speed,
                              humanize: preset.humanize,
                              formantPreserved: preset.formantPreserved,
                              dryWet: preset.dryWet,
                            },
                            mergeKey: `ap-preset-${track.id}`,
                          })
                        }
                        className={cn(
                          "min-h-10 rounded-full px-2 text-[13px] leading-4 font-medium",
                          active ? "bg-white text-ink" : "bg-panel-2 text-fg active:bg-elev-3",
                        )}
                      >
                        {preset.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              <SliderRow
                label="Amount"
                value={track.autopitch.amount}
                display={`${track.autopitch.amount}%`}
                min={0}
                max={100}
                step={1}
                disabled={!track.autopitch.enabled}
                onChange={(amount) =>
                  dispatch({ type: "SET_TRACK_AUTOPITCH", id: track.id, patch: { amount }, mergeKey: `ap-amount-${track.id}` })
                }
              />
              <SliderRow
                label="Speed"
                value={track.autopitch.speed}
                display={`${track.autopitch.speed}%`}
                min={0}
                max={100}
                step={1}
                disabled={!track.autopitch.enabled}
                onChange={(speed) =>
                  dispatch({ type: "SET_TRACK_AUTOPITCH", id: track.id, patch: { speed }, mergeKey: `ap-speed-${track.id}` })
                }
              />
              <SliderRow
                label="Humanize"
                value={track.autopitch.humanize}
                display={`${track.autopitch.humanize}%`}
                min={0}
                max={100}
                step={1}
                disabled={!track.autopitch.enabled}
                onChange={(humanize) =>
                  dispatch({ type: "SET_TRACK_AUTOPITCH", id: track.id, patch: { humanize }, mergeKey: `ap-humanize-${track.id}` })
                }
              />
              <SliderRow
                label="Dry / Wet"
                value={track.autopitch.dryWet}
                display={`${track.autopitch.dryWet}%`}
                min={0}
                max={100}
                step={1}
                disabled={!track.autopitch.enabled}
                onChange={(dryWet) =>
                  dispatch({ type: "SET_TRACK_AUTOPITCH", id: track.id, patch: { dryWet }, mergeKey: `ap-wet-${track.id}` })
                }
              />

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    actions.openPanel("effects")
                    onSwitchTab("effects")
                  }}
                  className="flex-1 rounded-full bg-panel-2 py-2.5 text-[13px] font-semibold text-fg active:bg-elev-3"
                >
                  Mix &amp; FX
                </button>
                <button
                  type="button"
                  onClick={() => {
                    actions.openPanel("editor")
                    onSwitchTab("editor")
                  }}
                  className="flex-1 rounded-full bg-panel-2 py-2.5 text-[13px] font-semibold text-fg active:bg-elev-3"
                >
                  Track settings
                </button>
              </div>
            </div>
          ) : null}

          {tab === "effects" ? (
            <div className="flex flex-col gap-5 pb-2">
              <div className="flex items-center justify-between gap-3 rounded-2xl bg-panel-2 px-4 py-3">
                <div className="flex flex-col">
                  <span className="text-[14px] leading-5 font-semibold text-fg">AutoPitch insert</span>
                  <span className="text-[12px] leading-4 text-fg-2">Pitch correction on this track</span>
                </div>
                <Switch
                  label="AutoPitch insert"
                  checked={track.autopitch.enabled}
                  onChange={(enabled) =>
                    dispatch({ type: "SET_TRACK_AUTOPITCH", id: track.id, patch: { enabled }, mergeKey: `ap-enable-${track.id}` })
                  }
                />
              </div>

              <SliderRow
                label="Reverb"
                value={track.reverb}
                display={`${Math.round(track.reverb)}%`}
                min={0}
                max={100}
                step={1}
                onChange={(reverb) =>
                  dispatch({ type: "SET_TRACK_REVERB", id: track.id, reverb, mergeKey: `reverb-${track.id}` })
                }
              />
              <SliderRow
                label="Volume"
                value={track.volumeDb}
                display={formatDb(track.volumeDb)}
                min={MIN_DB}
                max={MAX_DB}
                step={0.5}
                onChange={(db) =>
                  dispatch({ type: "SET_TRACK_VOLUME", id: track.id, db, mergeKey: `volume-${track.id}` })
                }
              />
              <SliderRow
                label="Pan"
                value={track.pan}
                display={track.pan === 0 ? "Center" : `${track.pan > 0 ? "R" : "L"} ${Math.abs(Math.round(track.pan))}`}
                min={-100}
                max={100}
                step={1}
                onChange={(pan) =>
                  dispatch({ type: "SET_TRACK_PAN", id: track.id, pan, mergeKey: `pan-${track.id}` })
                }
              />

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    actions.openPanel("autopitch")
                    onSwitchTab("autopitch")
                  }}
                  className="flex-1 rounded-full bg-panel-2 py-2.5 text-[13px] font-semibold text-fg active:bg-elev-3"
                >
                  AutoPitch settings
                </button>
                <button
                  type="button"
                  onClick={() => {
                    actions.openPanel("editor")
                    onSwitchTab("editor")
                  }}
                  className="flex-1 rounded-full bg-panel-2 py-2.5 text-[13px] font-semibold text-fg active:bg-elev-3"
                >
                  Track settings
                </button>
              </div>
            </div>
          ) : null}

          {tab === "editor" ? (
            <div className="flex flex-col gap-5 pb-2">
              <label className="flex flex-col gap-2">
                <span className="text-[13px] leading-5 font-medium text-fg">Track name</span>
                <input
                  type="text"
                  value={track.name}
                  maxLength={40}
                  placeholder={track.kind === "voice" ? "Voice/Audio" : "Track name"}
                  onChange={(event) =>
                    dispatch({ type: "SET_TRACK_NAME", id: track.id, name: event.target.value })
                  }
                  className="h-11 rounded-xl bg-panel-2 px-4 text-[15px] text-fg outline-none placeholder:text-fg-3 focus-visible:ring-2 focus-visible:ring-white/40"
                />
              </label>

              <SliderRow
                label="Volume"
                value={track.volumeDb}
                display={formatDb(track.volumeDb)}
                min={MIN_DB}
                max={MAX_DB}
                step={0.5}
                onChange={(db) =>
                  dispatch({ type: "SET_TRACK_VOLUME", id: track.id, db, mergeKey: `volume-${track.id}` })
                }
              />
              <SliderRow
                label="Pan"
                value={track.pan}
                display={track.pan === 0 ? "Center" : `${track.pan > 0 ? "R" : "L"} ${Math.abs(Math.round(track.pan))}`}
                min={-100}
                max={100}
                step={1}
                onChange={(pan) =>
                  dispatch({ type: "SET_TRACK_PAN", id: track.id, pan, mergeKey: `pan-${track.id}` })
                }
              />

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => actions.duplicateTrack(track.id)}
                  className="flex-1 rounded-full bg-panel-2 py-2.5 text-[13px] font-semibold text-fg active:bg-elev-3"
                >
                  Duplicate track
                </button>
                <button
                  type="button"
                  disabled={doc.tracks.length <= 1}
                  onClick={() => {
                    actions.deleteTrack(track.id)
                    onClose()
                  }}
                  className="flex-1 rounded-full bg-brand/20 py-2.5 text-[13px] font-semibold text-brand active:bg-brand/30 disabled:opacity-40"
                >
                  Delete track
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  )
}
