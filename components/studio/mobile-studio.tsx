"use client"

import { useEffect, useState, type CSSProperties, type ReactNode } from "react"
import { cn } from "@/lib/utils"
import { useStudio } from "./studio-context"
import type { BottomTab } from "./studio-context"
import { SidePanel } from "./side-panel"
import {
  BEATS_PER_BAR,
  formatBarsBeats,
  formatTime,
  type Track,
} from "./studio-state"
import {
  IconAutomation,
  IconAutoPitch,
  IconBeats,
  IconCloudUpload,
  IconCrown,
  IconEdit,
  IconFxPlus,
  IconHeadphones,
  IconMastering,
  IconMetronome,
  IconMic,
  IconNotePlus,
  IconPlay,
  IconPlus,
  IconRedo,
  IconRepeat,
  IconSkipBack,
  IconSliders,
  IconSnap,
  IconUndo,
  IconVolumeBar,
} from "./icons"
import {
  DsButton,
  DsIconButton,
  FxPresetButton,
  RecordButton,
  SegmentedControl,
  type SegmentedControlOption,
} from "./official"

type TrackChoice = {
  title: string
  description: string
  kind: Track["kind"]
  glyph: ReactNode
  tone: string
}

const TRACK_CHOICES: TrackChoice[] = [
  { title: "Voice/Audio", description: "Record with AutoPitch + FX", kind: "voice", glyph: <IconMic size={24} />, tone: "bg-brand" },
  { title: "Guitar", description: "Jam with Amps + FX", kind: "audio", glyph: <IconNotePlus size={24} />, tone: "bg-cyan" },
  { title: "Bass", description: "Find your signature tone", kind: "audio", glyph: <IconMastering size={24} />, tone: "bg-blue" },
  { title: "Looper", description: "Easily make complete tracks", kind: "audio", glyph: <IconRepeat size={24} />, tone: "bg-amber" },
  { title: "Virtual Instruments", description: "Record kits, keys and more", kind: "audio", glyph: <IconMetronome size={24} />, tone: "bg-green" },
  { title: "Sampler", description: "Turn any sound into an instrument", kind: "audio", glyph: <IconAutoPitch size={24} />, tone: "bg-accent" },
  { title: "Drum Machine", description: "Make beats in seconds", kind: "audio", glyph: <IconBeats size={24} />, tone: "bg-orange" },
]

const DISCOVER_CHOICES = [
  { title: "Palette", description: "Find matching loops", glyph: <IconBeats size={24} />, tone: "bg-accent", tab: "loops" as const },
  { title: "SongStarter", description: "Generate musical ideas", glyph: <IconPlay size={24} />, tone: "bg-blue", tab: "beats" as const },
]

const ICON_BUTTON_STYLE: CSSProperties = { "--button-icon-height": "24px" } as CSSProperties
const LARGE_ICON_BUTTON_STYLE: CSSProperties = { "--button-icon-height": "26px", width: 44, height: 44 } as CSSProperties

function PauseGlyph() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="6" y="4" width="4" height="16" rx="1.2" fill="currentColor" />
      <rect x="14" y="4" width="4" height="16" rx="1.2" fill="currentColor" />
    </svg>
  )
}

function NewTrackSheet({ onClose }: { onClose: () => void }) {
  const { actions } = useStudio()

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [onClose])

  const addTrack = (choice: TrackChoice) => {
    actions.addTrack({ name: choice.title === "Voice/Audio" ? "" : choice.title, kind: choice.kind })
    onClose()
  }

  const openDiscovery = (tab: "loops" | "beats") => {
    onClose()
    actions.setSideTab(tab)
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end bg-black/70"
      role="presentation"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="mobile-new-track-title"
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[calc(100dvh-20px)] w-full flex-col rounded-t-[26px] bg-panel px-6 pb-[max(env(safe-area-inset-bottom),16px)] pt-3 shadow-[0_-16px_50px_rgba(0,0,0,0.5)]"
      >
        <div aria-hidden="true" className="mx-auto mb-4 h-1 w-12 shrink-0 rounded-full bg-fg-3" />
        <div className="mb-3 flex shrink-0 items-center justify-between gap-4">
          <h2 id="mobile-new-track-title" className="text-[26px] font-semibold leading-tight text-fg">
            New Track
          </h2>
          <DsButton
            color="monetization"
            size="medium"
            aria-label="Get BandLab Membership"
            onClick={() => onClose()}
            iconAfter={<IconCrown size={16} />}
          >
            Get
          </DsButton>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="flex flex-col">
            {TRACK_CHOICES.map((choice) => (
              <button
                key={choice.title}
                type="button"
                onClick={() => addTrack(choice)}
                className="flex min-h-[64px] items-center gap-4 rounded-xl px-0.5 py-2 text-left active:bg-elev"
              >
                <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-full text-onnight", choice.tone)}>
                  {choice.glyph}
                </span>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-[16px] font-semibold leading-5 text-fg">{choice.title}</span>
                  <span className="text-[14px] leading-5 text-fg-2">{choice.description}</span>
                </span>
                {choice.title === "Virtual Instruments" || choice.title === "Sampler" || choice.title === "Drum Machine" ? (
                  <span className="ml-auto rounded bg-panel-2 px-1.5 py-0.5 text-[11px] font-bold leading-4 text-fg">MIDI</span>
                ) : null}
              </button>
            ))}
          </div>

          <h3 className="mb-1 mt-2 text-[19px] font-semibold leading-6 text-fg">Discover</h3>
          <div className="flex flex-col">
            {DISCOVER_CHOICES.map((choice) => (
              <button
                key={choice.title}
                type="button"
                onClick={() => openDiscovery(choice.tab)}
                className="flex min-h-[62px] items-center gap-4 rounded-xl px-0.5 py-2 text-left active:bg-elev"
              >
                <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-full text-onnight", choice.tone)}>
                  {choice.glyph}
                </span>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-[16px] font-semibold leading-5 text-fg">{choice.title}</span>
                  <span className="text-[14px] leading-5 text-fg-2">{choice.description}</span>
                </span>
                {choice.title === "SongStarter" ? (
                  <span className="rounded bg-blue px-1.5 py-0.5 text-[11px] font-bold leading-4 text-white">AI</span>
                ) : null}
              </button>
            ))}
          </div>
        </div>

        <div className="grid shrink-0 grid-cols-3 gap-2 pt-3">
          <button
            type="button"
            onClick={() => {
              onClose()
              actions.openFilePicker()
            }}
            className="flex min-h-[72px] flex-col items-center justify-center gap-1 rounded-2xl bg-panel-2 text-fg active:bg-elev-3"
          >
            <IconNotePlus size={24} />
            <span className="text-[14px] font-semibold">Import</span>
          </button>
          <button
            type="button"
            onClick={() => openDiscovery("loops")}
            className="flex min-h-[72px] flex-col items-center justify-center gap-1 rounded-2xl bg-panel-2 text-fg active:bg-elev-3"
          >
            <IconBeats size={24} />
            <span className="text-[14px] font-semibold">Sounds</span>
          </button>
          <button
            type="button"
            onClick={() => openDiscovery("beats")}
            className="flex min-h-[72px] flex-col items-center justify-center gap-1 rounded-2xl bg-panel-2 text-fg active:bg-elev-3"
          >
            <IconBeats size={24} />
            <span className="text-[14px] font-semibold">Beats</span>
          </button>
        </div>
      </section>
    </div>
  )
}

const MODE_OPTIONS: SegmentedControlOption[] = [
  { id: "audio", icon: <IconVolumeBar size={24} />, ariaLabel: "Audio" },
  { id: "edit", icon: <IconEdit size={24} />, ariaLabel: "Edit", title: "Edit" },
  { id: "mastering", icon: <IconMastering size={24} />, ariaLabel: "Master", title: "Master" },
]

const TOOL_OPTIONS: SegmentedControlOption[] = [
  { id: "mic", icon: <IconMic size={24} />, ariaLabel: "Microphone input" },
  {
    id: "effects",
    icon: <IconFxPlus width={36} height={24} style={{ width: 36, height: 24 }} />,
    ariaLabel: "Effects",
  },
  { id: "autopitch", icon: <IconAutoPitch size={24} />, label: "AutoPitch", ariaLabel: "AutoPitch" },
]

export function MobileStudio() {
  const {
    doc,
    state,
    ui,
    dispatch,
    actions,
    dirty,
    savedLabel,
    notice,
    mobileTimeDisplayElRef,
    mobilePlayheadElRef,
    engine,
    updateUi,
  } = useStudio()
  const [newTrackOpen, setNewTrackOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<(typeof MODE_OPTIONS)[number]["id"]>("audio")
  const timeText = ui.timeMode === "time" ? formatTime((doc.playhead * 60) / doc.bpm) : formatBarsBeats(doc.playhead)
  const rulerBars = Array.from({ length: 6 }, (_, index) => index)
  const barWidth = BEATS_PER_BAR * doc.pxPerBeat

  const seekAt = (clientX: number, element: HTMLDivElement) => {
    const bounds = element.getBoundingClientRect()
    const beat = (clientX - bounds.left + element.scrollLeft) / doc.pxPerBeat
    actions.seek(beat, { snap: doc.snap })
  }

  return (
    <main className="relative flex h-full min-h-0 w-full flex-col overflow-hidden bg-ink text-fg">
      <header className="shrink-0 px-4 pt-[max(env(safe-area-inset-top),12px)]">
        <div className="relative flex h-6 items-center justify-center" aria-hidden="true">
          <span className="size-1.5 rounded-full bg-orange" />
        </div>
        <div className="mt-8 flex h-11 items-center justify-between gap-3">
          <DsIconButton
            color="transparent"
            size="medium"
            shape="circle"
            label="Undo"
            title="Undo"
            disabled={state.past.length === 0}
            onClick={actions.undo}
            icon={<IconUndo size={24} />}
            style={LARGE_ICON_BUTTON_STYLE}
          />

          <SegmentedControl
            ariaLabel="Studio modes"
            options={MODE_OPTIONS}
            value={activeTab}
            onChange={(id) => {
              const mode = id as (typeof MODE_OPTIONS)[number]["id"]
              setActiveTab(mode)
              if (mode === "edit") actions.openPanel("editor")
              if (mode === "mastering") actions.setSideTab("mastering")
            }}
            size="medium"
            contrast
            minHeight={40}
            itemPadding="4px 18px"
            iconSize={24}
            className="studio-mobile-modes"
          />

          <DsIconButton
            color="transparent"
            size="medium"
            shape="circle"
            label="Save project"
            title={dirty ? "Save project" : `Saved ${savedLabel}`}
            onClick={() => actions.save()}
            icon={<IconCloudUpload size={24} />}
            style={LARGE_ICON_BUTTON_STYLE}
          />
        </div>
      </header>

      <section aria-label="Studio timeline" className="relative flex min-h-0 flex-1 flex-col">
        <div className="flex h-7 shrink-0 items-center border-b border-line bg-panel">
          <div className="flex h-full w-1/2 shrink-0 items-center gap-1 border-r border-line px-1">
            <button
              type="button"
              aria-label="Change display mode"
              onClick={() => updateUi({ timeMode: ui.timeMode === "time" ? "beats" : "time" })}
              className="min-w-0 flex-1 truncate text-left text-[17px] font-normal tabular text-fg"
            >
              <span ref={mobileTimeDisplayElRef} suppressHydrationWarning>{timeText}</span>
            </button>
            <DsIconButton
              color="tertiary"
              size="tiny"
              shape="circle"
              className="mix-editor-toggle-button"
              label="Show or hide automation"
              aria-pressed={ui.automationVisible}
              onClick={() => updateUi({ automationVisible: !ui.automationVisible })}
              icon={<IconAutomation size={16} />}
              style={{ "--button-icon-height": "18px" } as CSSProperties}
            />
            <span className="shrink-0 text-[11px] tabular text-fg-3">{doc.bpm} bpm</span>
            <span className="shrink-0 text-[12px] text-fg-2">4/4</span>
          </div>
          <div className="relative h-full min-w-0 flex-1 overflow-hidden">
            <div className="absolute inset-0" style={{ backgroundSize: `${barWidth}px 100%`, backgroundImage: "linear-gradient(to right, rgba(194,215,242,.18) 1px, transparent 1px)" }} />
            {doc.cycle ? (
              <div
                aria-hidden="true"
                className="absolute inset-y-0 bg-brand/20"
                style={{ left: `${(doc.cycleStart / BEATS_PER_BAR) * barWidth}px`, width: `${((doc.cycleEnd - doc.cycleStart) / BEATS_PER_BAR) * barWidth}px` }}
              />
            ) : null}
            {rulerBars.map((bar) => (
              <button
                key={bar}
                type="button"
                aria-label={`Go to bar ${bar + 1}`}
                onClick={() => actions.seek(bar * BEATS_PER_BAR)}
                className="absolute inset-y-0 flex w-10 items-start pl-1 pt-0.5 text-left text-[14px] text-fg-3"
                style={{ left: bar * barWidth }}
              >
                {bar + 1}
              </button>
            ))}
          </div>
          <div className="flex h-full items-center pr-1">
            <DsIconButton
              color="tertiary"
              size="compact"
              shape="circle"
              className="mix-editor-toggle-button"
              label="Snap to grid"
              aria-pressed={doc.snap}
              onClick={() => dispatch({ type: "TOGGLE_SNAP" })}
              icon={<IconSnap size={16} />}
              style={{ "--button-icon-height": "18px" } as CSSProperties}
            />
          </div>
        </div>

        <div className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {doc.tracks.map((item, index) => {
            const selected = item.id === doc.selectedTrackId
            const title = item.name || (item.kind === "voice" ? "Voice/Audio" : `Track ${index + 1}`)
            return (
              <div key={item.id} className={cn("flex min-h-[72px] border-b border-line", selected ? "bg-green/15" : "bg-panel")}>
                <div className="flex w-1/2 shrink-0 flex-col justify-center gap-1 border-r border-line px-4">
                  <button
                    type="button"
                    aria-label={`Select ${title}`}
                    aria-pressed={selected}
                    onClick={() => actions.selectTrack(item.id)}
                    className="flex min-w-0 items-center gap-3 text-left"
                  >
                    <IconMic size={26} className={cn("shrink-0", selected ? "text-green" : "text-fg-2")} />
                    <span className={cn("truncate text-[16px] font-semibold", selected ? "text-green" : "text-fg")}>{title}</span>
                  </button>
                  <div className="pl-[38px]">
                    <FxPresetButton
                      className="studio-mobile-fx"
                      onClick={() => {
                        actions.selectTrack(item.id)
                        actions.openPanel("effects")
                      }}
                    />
                  </div>
                </div>

                <div
                  role="button"
                  tabIndex={0}
                  aria-label={`${title} timeline`}
                  onClick={(event) => seekAt(event.clientX, event.currentTarget)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault()
                      actions.seek(doc.playhead + 1, { snap: doc.snap })
                    }
                  }}
                  className="relative min-w-0 flex-1 overflow-hidden touch-pan-x"
                  style={{ backgroundImage: "linear-gradient(to right, rgba(194,215,242,.16) 1px, transparent 1px)", backgroundSize: `${barWidth}px 100%` }}
                >
                  {item.regions.map((region) => (
                    <button
                      key={region.id}
                      type="button"
                      aria-label={`${region.name || title} clip`}
                      onClick={(event) => {
                        event.stopPropagation()
                        actions.selectRegion(item.id, region.id)
                      }}
                      className="absolute inset-y-2 flex min-w-8 items-center overflow-hidden rounded-md bg-accent/75 px-2 text-left text-[11px] text-white"
                      style={{ left: region.start * doc.pxPerBeat, width: Math.max(34, region.length * doc.pxPerBeat) }}
                    >
                      <span className="truncate">{region.name || title}</span>
                    </button>
                  ))}
                </div>
              </div>
            )
          })}

          <div className="flex">
            <DsButton
              color="tertiary"
              size="compact"
              aria-label="Import audio onto the timeline"
              title="Add Track"
              onClick={actions.openFilePicker}
              icon={<IconPlus size={24} />}
              className="studio-mobile-add-track"
            />
            <div className="flex-1" />
          </div>

          <div
            ref={mobilePlayheadElRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-1/2 z-30 w-px bg-fg"
            style={{ transform: `translate3d(${doc.playhead * doc.pxPerBeat}px, 0, 0)` }}
          />
          <span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-0 z-30 size-2 -translate-x-1/2 rounded-full bg-fg" />

          <DsIconButton
            color="tertiary"
            size="large"
            shape="circle"
            label="New track"
            title="New track"
            onClick={() => setNewTrackOpen(true)}
            icon={<IconNotePlus size={24} />}
            className="studio-mobile-new-track shadow-lg"
            style={{ width: 56, height: 56, "--button-icon-height": "26px" } as CSSProperties}
          />
        </div>
      </section>

      <footer className="z-20 shrink-0 bg-ink pb-[max(env(safe-area-inset-bottom),20px)]">
        <div className="flex h-[58px] items-center justify-between gap-2 px-4">
          <SegmentedControl
            ariaLabel="Track tools"
            options={TOOL_OPTIONS}
            value={ui.bottomTab}
            onChange={(id) => {
              if (id === "mic") {
                void engine.acquireMic()
                void engine.refreshDevices()
                return
              }
              updateUi({ bottomTab: id as BottomTab })
            }}
            size="medium"
            minHeight={44}
            itemPadding="4px 12px"
            iconSize={24}
            className="studio-mobile-tools"
          />
          <div className="flex items-center gap-1">
            <DsIconButton
              color="transparent"
              size="medium"
              shape="circle"
              className="mix-editor-toggle-button"
              label="Mastering"
              aria-pressed={ui.sideTab === "mastering"}
              onClick={() => actions.setSideTab("mastering")}
              icon={<IconMastering size={24} />}
              style={LARGE_ICON_BUTTON_STYLE}
            />
            <DsIconButton
              color="transparent"
              size="medium"
              shape="circle"
              className="mix-editor-toggle-button"
              label="Monitoring headphones"
              aria-pressed={ui.monitoring}
              onClick={() => {
                const monitoring = !ui.monitoring
                updateUi({ monitoring })
                engine.setMonitoring(monitoring)
              }}
              icon={<IconHeadphones size={24} />}
              style={
                {
                  ...LARGE_ICON_BUTTON_STYLE,
                  "--accent-color": "var(--ds-color-tint-green-base)",
                } as CSSProperties
              }
            />
          </div>
        </div>

        <div className="flex h-[64px] items-center justify-between px-3">
          <DsIconButton
            color="transparent"
            size="medium"
            shape="circle"
            label="Studio settings"
            onClick={() => setActiveTab("edit")}
            icon={<IconSliders size={24} />}
            style={ICON_BUTTON_STYLE}
          />
          <DsIconButton
            color="transparent"
            size="medium"
            shape="circle"
            label="Undo"
            disabled={state.past.length === 0}
            onClick={actions.undo}
            icon={<IconUndo size={24} />}
            style={ICON_BUTTON_STYLE}
          />
          <DsIconButton
            color="transparent"
            size="medium"
            shape="circle"
            label="Go to start"
            onClick={actions.jumpToStart}
            icon={<IconSkipBack size={24} />}
            style={ICON_BUTTON_STYLE}
          />
          <RecordButton
            className="studio-mobile-record"
            aria-label={ui.recording ? "Stop recording" : "Start recording"}
            title={ui.recording ? "Stop recording" : "Start recording"}
            recording={ui.recording}
            onClick={actions.toggleRecord}
          />
          <DsIconButton
            color="transparent"
            size="medium"
            shape="circle"
            label={ui.playing ? "Pause" : "Play"}
            onClick={actions.togglePlay}
            icon={ui.playing ? <PauseGlyph /> : <IconPlay size={24} />}
            style={ICON_BUTTON_STYLE}
          />
          <DsIconButton
            color="transparent"
            size="medium"
            shape="circle"
            label="Redo"
            disabled={state.future.length === 0}
            onClick={actions.redo}
            icon={<IconRedo size={24} />}
            style={ICON_BUTTON_STYLE}
          />
          <DsIconButton
            color="transparent"
            size="medium"
            shape="circle"
            className="mix-editor-toggle-button"
            label="Toggle metronome"
            aria-pressed={doc.metronome}
            onClick={() => dispatch({ type: "TOGGLE_METRONOME" })}
            icon={<IconMetronome size={24} />}
            style={
              {
                ...ICON_BUTTON_STYLE,
                "--accent-color": "var(--ds-color-tint-green-base)",
              } as CSSProperties
            }
          />
        </div>
      </footer>

      {notice ? (
        <div role="status" aria-live="polite" className="absolute bottom-[138px] left-1/2 z-[70] max-w-[calc(100%-32px)] -translate-x-1/2 rounded-full bg-fg px-4 py-2 text-center text-[13px] font-medium text-ink shadow-xl">
          {notice}
        </div>
      ) : null}
      {ui.sideTab ? <SidePanel /> : null}
      {newTrackOpen ? <NewTrackSheet onClose={() => setNewTrackOpen(false)} /> : null}
    </main>
  )
}
