"use client"

import { cn } from "@/lib/utils"
import {
  IconAutomation,
  IconAutomix,
  IconChevronDown,
  IconChevronRight,
  IconCrown,
  IconMic,
  IconMoreVertical,
  IconPlus,
  IconStretch,
} from "./icons"
import { useStudio } from "./studio-context"
import { dbToPercent, formatDb, percentToDb, trackHeight, type Track } from "./studio-state"
import { Knob, VolumeSlider } from "./ui"

function TrackHeader({ track, index }: { track: Track; index: number }) {
  const { doc, dispatch, actions } = useStudio()
  const selected = doc.selectedTrackId === track.id
  const mergeKey = (kind: string) => `${kind}-${track.id}`

  return (
    <div className="relative shrink-0" style={{ height: trackHeight(track) }}>
      <div
        className={cn(
          "relative flex h-full flex-col px-2 py-1",
          selected ? "bg-line" : "bg-elev",
        )}
      >
        {selected ? (
          <span aria-hidden="true" className="absolute inset-y-0 left-0 w-[3px] bg-accent" />
        ) : null}

        <div className="flex h-5 items-center gap-1">
          <button
            type="button"
            aria-label="Audio input settings"
            title="Audio Input"
            onClick={() => actions.openPanel("autopitch")}
            className="-ml-1.5 flex size-6 shrink-0 items-center justify-center rounded text-accent transition-colors hover:bg-elev-2"
          >
            <IconMic size={18} />
          </button>
          <span className="w-[22px] shrink-0 text-[12px] font-medium leading-4 text-fg-2 tabular">
            {String(index + 1).padStart(2, "0")}
          </span>
          <input
            aria-label="Track name"
            value={track.name}
            placeholder="Untitled track"
            onChange={(event) =>
              dispatch({
                type: "SET_TRACK_NAME",
                id: track.id,
                name: event.target.value,
              })
            }
            className="min-w-0 flex-1 truncate bg-transparent text-[12px] font-medium text-fg outline-none placeholder:text-fg-4"
          />
          <button
            type="button"
            aria-label="More actions"
            className="flex w-3 shrink-0 justify-center text-fg-2 transition-colors hover:text-fg"
          >
            <IconMoreVertical size={12} />
          </button>
          <div className="ml-1 flex h-[18px] shrink-0 items-center overflow-hidden rounded-[7px] bg-elev-2">
            <button
              type="button"
              title="Mute (Shift + M)"
              aria-label="Mute"
              aria-pressed={track.muted}
              onClick={() => actions.toggleMute(track.id)}
              className={cn(
                "h-[18px] w-6 text-[12px] font-medium leading-none transition-colors",
                track.muted ? "bg-amber text-ink" : "text-fg-2 hover:text-fg",
              )}
            >
              M
            </button>
            <button
              type="button"
              title="Solo (Shift + S)"
              aria-label="Solo"
              aria-pressed={track.solo}
              onClick={() => actions.toggleSolo(track.id)}
              className={cn(
                "h-[18px] w-6 text-[12px] font-medium leading-none transition-colors",
                track.solo ? "bg-amber text-ink" : "text-fg-2 hover:text-fg",
              )}
            >
              S
            </button>
          </div>
          <button
            type="button"
            title={track.collapsed ? "Expand Track" : "Collapse Track"}
            aria-label={track.collapsed ? "Expand Track" : "Collapse Track"}
            aria-expanded={!track.collapsed}
            onClick={() => dispatch({ type: "TOGGLE_COLLAPSE", id: track.id })}
            className="ml-1 flex size-6 shrink-0 items-center justify-center rounded-md bg-elev-2 text-fg-2 transition-colors hover:bg-elev-3 hover:text-fg"
          >
            <IconChevronDown
              size={16}
              className={cn("transition-transform", track.collapsed && "-rotate-90")}
            />
          </button>
        </div>

        {track.collapsed ? null : (
          <>
            <div className="mt-0.5 flex h-4 items-center pl-5">
              <button
                type="button"
                title="Effects"
                onClick={() => actions.openPanel("effects")}
                className="flex h-4 items-center rounded-full bg-elev-2 px-2 text-[10px] font-semibold leading-none text-fg-2 transition-colors hover:bg-elev-3 hover:text-fg"
              >
                +FX
              </button>
            </div>

            <div className="mt-[3px] flex h-8 items-center gap-4 pl-5">
              <VolumeSlider
                valueDb={track.volumeDb}
                toPercent={dbToPercent}
                fromPercent={percentToDb}
                onChange={(db) =>
                  dispatch({
                    type: "SET_TRACK_VOLUME",
                    id: track.id,
                    db,
                    mergeKey: mergeKey("volume"),
                  })
                }
                onCommit={() => dispatch({ type: "END_MERGE" })}
                formatValue={formatDb}
                ariaLabel={`${track.name || "Track"} volume`}
                className="w-[182px]"
                accent="#b400ff"
              />
              <div className="relative flex shrink-0 items-center">
                <Knob
                  value={track.pan}
                  min={-100}
                  max={100}
                  step={5}
                  onChange={(pan) =>
                    dispatch({
                      type: "SET_TRACK_PAN",
                      id: track.id,
                      pan,
                      mergeKey: mergeKey("pan"),
                    })
                  }
                  onCommit={() => dispatch({ type: "END_MERGE" })}
                  label=""
                  format={(value) => String(Math.round(value))}
                  ariaLabel={`${track.name || "Track"} pan`}
                />
                <span className="pointer-events-none absolute bottom-0 left-0 text-[10px] leading-none text-fg-3">
                  L
                </span>
                <span className="pointer-events-none absolute bottom-0 right-0 text-[10px] leading-none text-fg-3">
                  R
                </span>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export function TrackHeaderColumn() {
  const { doc, ui, dispatch, updateUi, actions } = useStudio()

  return (
    <div className="flex w-[280px] shrink-0 flex-col">
      <div className="flex h-10 shrink-0 items-center justify-between px-2">
        <button
          type="button"
          title="Add Track (Shift + T)"
          onClick={() => actions.addTrack()}
          className="flex h-8 items-center gap-1 rounded-full bg-elev-2 pl-2 pr-3 text-[14px] font-medium text-fg transition-colors hover:bg-elev-3"
        >
          <IconPlus size={20} />
          Add Track
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            title="Show/Hide Automation (A)"
            aria-label="Show/Hide Automation"
            aria-pressed={ui.automationVisible}
            onClick={() => updateUi({ automationVisible: !ui.automationVisible })}
            className={cn(
              "flex size-8 items-center justify-center rounded-full bg-elev-2 transition-colors hover:bg-elev-3",
              ui.automationVisible ? "text-blue" : "text-fg",
            )}
          >
            <IconAutomation size={16} />
          </button>
          <button
            type="button"
            title="Toggle Region Stretch Mode"
            aria-label="Toggle Region Stretch Mode"
            aria-pressed={ui.stretchMode}
            onClick={() => updateUi({ stretchMode: !ui.stretchMode })}
            className={cn(
              "flex size-8 items-center justify-center rounded-full bg-elev-2 transition-colors hover:bg-elev-3",
              ui.stretchMode ? "text-blue" : "text-fg",
            )}
          >
            <IconStretch size={16} />
          </button>
        </div>
      </div>

      <div className="no-scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto">
        {doc.tracks.map((track, index) => (
          <TrackHeader key={track.id} track={track} index={index} />
        ))}
        <div aria-hidden="true" className="h-1 shrink-0" />
        <button
          type="button"
          title="AutoMix"
          className="flex h-9 shrink-0 items-center gap-2 bg-panel-2 px-2 text-left transition-colors hover:bg-panel"
        >
          <IconAutomix size={20} className="shrink-0 text-fg-2" />
          <span className="text-[12px] font-medium leading-4 text-fg">AutoMix</span>
          <span className="flex h-4 items-center rounded-[3px] bg-blue px-1 text-[10px] font-bold leading-none text-white">
            AI
          </span>
          <IconCrown size={14} className="text-amber" />
          <IconChevronRight size={16} className="ml-auto text-fg-2" />
        </button>
        <div className="min-h-0 flex-1" />
      </div>
    </div>
  )
}
