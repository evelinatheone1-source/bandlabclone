"use client"

import { useEffect, useState, type ReactNode } from "react"
import { cn } from "@/lib/utils"
import { useStudio } from "./studio-context"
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
  IconSnap,
  IconUndo,
  IconSliders,
  IconVolumeBar,
} from "./icons"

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

const TRACK_TABS = [
  { id: "audio", label: "Audio", Icon: IconVolumeBar },
  { id: "edit", label: "Edit", Icon: IconEdit },
  { id: "mastering", label: "Master", Icon: IconMastering },
] as const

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
          <button
            type="button"
            aria-label="Get BandLab Membership"
            onClick={() => onClose()}
            className="flex h-12 shrink-0 items-center gap-2 rounded-full bg-amber px-5 text-[16px] font-semibold text-ink"
          >
            Get
            <IconCrown size={20} />
          </button>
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
  const [activeTab, setActiveTab] = useState<(typeof TRACK_TABS)[number]["id"]>("audio")
  const track = doc.tracks.find((candidate) => candidate.id === doc.selectedTrackId) ?? doc.tracks[0]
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
        <div className="mt-8 flex h-10 items-center justify-between gap-3">
          <button
            type="button"
            aria-label="Undo"
            title="Undo"
            disabled={state.past.length === 0}
            onClick={actions.undo}
            className="flex size-10 shrink-0 items-center justify-center rounded-full text-fg disabled:text-fg-4"
          >
            <IconUndo size={30} />
          </button>

          <div role="group" aria-label="Studio modes" className="flex h-10 min-w-0 items-center rounded-full bg-panel-2 p-0.5">
            {TRACK_TABS.map(({ id, label, Icon }) => {
              const selected = activeTab === id
              return (
                <button
                  key={id}
                  type="button"
                  aria-label={label}
                  aria-pressed={selected}
                  onClick={() => {
                    setActiveTab(id)
                    if (id === "edit") actions.openPanel("editor")
                    if (id === "mastering") actions.setSideTab("mastering")
                  }}
                  className={cn(
                    "flex h-9 min-w-0 flex-1 items-center justify-center rounded-full px-4 transition-colors",
                    selected ? "bg-fg text-ink" : "text-fg hover:bg-elev-3",
                  )}
                >
                  <Icon size={28} />
                </button>
              )
            })}
          </div>

          <button
            type="button"
            aria-label="Save project"
            title={dirty ? "Save project" : `Saved ${savedLabel}`}
            onClick={() => actions.save()}
            className="flex size-10 shrink-0 items-center justify-center rounded-full text-fg active:bg-panel-2"
          >
            <IconCloudUpload size={30} />
          </button>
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
            <button
              type="button"
              aria-label="Show or hide automation"
              aria-pressed={ui.automationVisible}
              onClick={() => updateUi({ automationVisible: !ui.automationVisible })}
              className={cn("flex size-7 shrink-0 items-center justify-center rounded-full bg-panel-2", ui.automationVisible && "text-green")}
            >
              <IconAutomation size={18} />
            </button>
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
          <button
            type="button"
            aria-label="Snap to grid"
            aria-pressed={doc.snap}
            onClick={() => dispatch({ type: "TOGGLE_SNAP" })}
            className={cn("flex size-7 shrink-0 items-center justify-center rounded-full bg-panel-2", doc.snap ? "text-fg" : "text-fg-3")}
          >
            <IconSnap size={22} />
          </button>
        </div>

        <div className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {doc.tracks.map((item, index) => {
            const selected = item.id === doc.selectedTrackId
            const title = item.name || (item.kind === "voice" ? "Voice/Audio" : `Track ${index + 1}`)
            return (
              <div key={item.id} className={cn("flex min-h-[72px] border-b border-line", selected ? "bg-green/15" : "bg-panel")}>
                <button
                  type="button"
                  aria-label={`Select ${title}`}
                  aria-pressed={selected}
                  onClick={() => actions.selectTrack(item.id)}
                  className="flex w-1/2 shrink-0 flex-col justify-center gap-1 border-r border-line px-4 text-left"
                >
                  <span className="flex items-center gap-3">
                    <IconMic size={26} className={selected ? "text-green" : "text-fg-2"} />
                    <span className={cn("truncate text-[16px] font-semibold", selected ? "text-green" : "text-fg")}>{title}</span>
                  </span>
                  <span className="pl-[38px]">
                    <span className="rounded-full bg-fg/15 px-3 py-1 text-[13px] font-semibold text-fg">+FX</span>
                  </span>
                </button>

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
            <button
              type="button"
              aria-label="Import audio onto the timeline"
              onClick={actions.openFilePicker}
              className="m-1.5 flex h-12 w-[calc(50%-12px)] items-center justify-center rounded-[14px] bg-panel-2 text-fg active:bg-elev-3"
            >
              <IconPlus size={34} />
            </button>
            <div className="flex-1" />
          </div>

          <div
            ref={mobilePlayheadElRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-1/2 z-30 w-px bg-fg"
            style={{ transform: `translate3d(${doc.playhead * doc.pxPerBeat}px, 0, 0)` }}
          />
          <span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-0 z-30 size-2 -translate-x-1/2 rounded-full bg-fg" />

          <button
            type="button"
            aria-label="New track"
            onClick={() => setNewTrackOpen(true)}
            className="absolute bottom-5 right-4 z-40 flex size-16 items-center justify-center rounded-full bg-panel-2 text-fg shadow-lg active:bg-elev-3"
          >
            <IconNotePlus size={34} />
          </button>
        </div>
      </section>

      <footer className="z-20 shrink-0 bg-ink pb-[max(env(safe-area-inset-bottom),28px)]">
        <div className="flex h-[54px] items-center justify-between gap-2 px-4">
          <div className="flex h-11 items-center gap-1 rounded-full bg-panel-2 p-1">
            <button
              type="button"
              aria-label="Microphone input"
              onClick={() => {
                void engine.acquireMic()
                void engine.refreshDevices()
              }}
              className="flex h-9 min-w-10 items-center justify-center rounded-full px-2 text-fg active:bg-elev-3"
            >
              <IconMic size={23} />
            </button>
            <button
              type="button"
              aria-label="Effects"
              aria-pressed={ui.bottomTab === "effects"}
              onClick={() => updateUi({ bottomTab: "effects" })}
              className={cn("flex h-9 items-center rounded-full px-2 text-[19px] font-semibold", ui.bottomTab === "effects" ? "text-fg" : "text-fg-2")}
            >
              +FX
            </button>
            <button
              type="button"
              aria-label="AutoPitch"
              aria-pressed={ui.bottomTab === "autopitch"}
              onClick={() => updateUi({ bottomTab: "autopitch" })}
              className={cn("flex h-9 items-center gap-1.5 rounded-full px-2 text-[14px] font-medium", ui.bottomTab === "autopitch" ? "text-fg" : "text-fg-2")}
            >
              <IconAutoPitch size={24} />
              AutoPitch
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Mastering"
              onClick={() => actions.setSideTab("mastering")}
              className="flex size-11 items-center justify-center rounded-full text-fg active:bg-panel-2"
            >
              <IconMastering size={27} />
            </button>
            <button
              type="button"
              aria-label="Monitoring headphones"
              aria-pressed={ui.monitoring}
              onClick={() => {
                const monitoring = !ui.monitoring
                updateUi({ monitoring })
                engine.setMonitoring(monitoring)
              }}
              className={cn("flex size-11 items-center justify-center rounded-full text-fg active:bg-panel-2", ui.monitoring && "text-green")}
            >
              <IconHeadphones size={27} />
            </button>
          </div>
        </div>

        <div className="flex h-[64px] items-center justify-between px-4">
          <button
            type="button"
            aria-label="Studio settings"
            onClick={() => setActiveTab("edit")}
            className="flex size-10 items-center justify-center rounded-full text-fg"
          >
            <IconSliders size={25} />
          </button>
          <button type="button" aria-label="Undo" disabled={state.past.length === 0} onClick={actions.undo} className="flex size-10 items-center justify-center rounded-full text-fg-3 disabled:text-fg-4">
            <IconUndo size={28} />
          </button>
          <button type="button" aria-label="Go to start" onClick={actions.jumpToStart} className="flex size-10 items-center justify-center rounded-full text-fg">
            <IconSkipBack size={29} />
          </button>
          <button
            type="button"
            aria-label={ui.recording ? "Stop recording" : "Start recording"}
            aria-pressed={ui.recording}
            onClick={actions.toggleRecord}
            className="flex size-[58px] shrink-0 items-center justify-center rounded-full bg-brand text-white active:scale-95"
          >
            <span className={cn("size-4 rounded-full bg-white", ui.recording && "rounded-sm")} />
          </button>
          <button type="button" aria-label={ui.playing ? "Pause" : "Play"} onClick={actions.togglePlay} className="flex size-10 items-center justify-center rounded-full text-fg">
            {ui.playing ? <span aria-hidden="true" className="flex gap-1"><span className="h-6 w-1.5 rounded-sm bg-fg" /><span className="h-6 w-1.5 rounded-sm bg-fg" /></span> : <IconPlay size={29} />}
          </button>
          <button type="button" aria-label="Redo" disabled={state.future.length === 0} onClick={actions.redo} className="flex size-10 items-center justify-center rounded-full text-fg-3 disabled:text-fg-4">
            <IconRedo size={28} />
          </button>
          <button
            type="button"
            aria-label="Toggle metronome"
            aria-pressed={doc.metronome}
            onClick={() => dispatch({ type: "TOGGLE_METRONOME" })}
            className={cn("flex size-10 items-center justify-center rounded-full text-fg", doc.metronome && "text-green")}
          >
            <IconMetronome size={27} />
          </button>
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
