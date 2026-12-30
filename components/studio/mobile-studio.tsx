"use client"

import { useEffect, useState, type CSSProperties, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { cn } from "@/lib/utils"
import { useStudio } from "./studio-context"
import { SidePanel } from "./side-panel"
import { AirwindowsPanel } from "./AirwindowsPanel"
import { BEATS_PER_BAR, formatBarsBeats, formatTime, mobilePxPerBeat, TRACK_COLORS, type Track } from "./studio-state"
import { LiveRecordingWaveform, SavedClipWaveform } from "./live-recording-waveform"
import { DsButton } from "./official"
import {
  IconAutoPitch,
  IconBeats,
  IconCrown,
  IconMastering,
  IconMic,
  IconMetronome,
  IconNotePlus,
  IconPlay,
  IconRepeat,
} from "./icons"
import {
  MobileIconAutoPitch,
  MobileIconAutomation,
  MobileIconBack,
  MobileIconCloud,
  MobileIconFx,
  MobileIconHeadphones,
  MobileIconHex,
  MobileIconMagnet,
  MobileIconMetronome,
  MobileIconMic,
  MobileIconNotePlus,
  MobileIconPlay,
  MobileIconPlus,
  MobileIconQuill,
  MobileIconRedo,
  MobileIconSkipBack,
  MobileIconSliders,
  MobileIconTrackMic,
  MobileIconUndo,
  MobileIconWand,
  MobileIconWave,
} from "./mobile-icons"

// The phone studio is a 1:1 copy of the BandLab iOS studio screen: every spacing,
// colour and icon below is measured from that capture (px values are CSS px there).

const BARS_IN_RULER = 16
const RULER_TICK_HEIGHT = 6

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

function PauseGlyph() {
  return (
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden="true">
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

const STUDIO_MODES = [
  { id: "audio", label: "Audio", icon: <MobileIconWave size={21} /> },
  { id: "edit", label: "Edit", icon: <MobileIconQuill size={22} /> },
  { id: "mastering", label: "Master", icon: <MobileIconHex size={24} /> },
] as const

type StudioMode = (typeof STUDIO_MODES)[number]["id"]

const HEADER_BUTTON = "flex size-11 shrink-0 items-center justify-center rounded-full text-fg active:bg-white/10"
const TRANSPORT_BUTTON = "flex size-11 shrink-0 items-center justify-center rounded-full"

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
    mobileTimeTenthsElRef,
    mobilePlayheadElRef,
    engine,
    getAudio,
    updateUi,
  } = useStudio()
  const router = useRouter()
  const [newTrackOpen, setNewTrackOpen] = useState(false)
  const [mode, setMode] = useState<StudioMode>("audio")
  const selectedTrack = doc.tracks.find((track) => track.id === doc.selectedTrackId) ?? doc.tracks[0]

  const pxPerBeat = mobilePxPerBeat(doc.pxPerBeat)
  const barWidth = BEATS_PER_BAR * pxPerBeat
  const playheadPx = doc.playhead * pxPerBeat
  const timeText = ui.timeMode === "time" ? formatTime((doc.playhead * 60) / doc.bpm) : formatBarsBeats(doc.playhead)
  const timeMain = ui.timeMode === "time" ? timeText.slice(0, -2) : timeText
  const timeTenths = ui.timeMode === "time" ? timeText.slice(-2) : ""
  const bars = Array.from({ length: BARS_IN_RULER }, (_, index) => index)
  const cycleLeft = doc.cycleStart * pxPerBeat
  const cycleWidth = Math.max(0, doc.cycleEnd - doc.cycleStart) * pxPerBeat

  const seekAt = (clientX: number, element: HTMLElement) => {
    const bounds = element.getBoundingClientRect()
    actions.seek((clientX - bounds.left) / pxPerBeat, { snap: doc.snap })
  }

  const selectMode = (next: StudioMode) => {
    setMode(next)
    if (next === "edit") actions.openPanel("editor")
    if (next === "mastering") actions.setSideTab("mastering")
  }

  return (
    <main className="relative flex h-full min-h-0 w-full flex-col overflow-hidden bg-ink text-fg">
      <header className="shrink-0">
        <div className="relative h-9" aria-hidden="true">
          <span className="absolute left-[55.3%] top-[29.3px] size-1.5 -translate-x-1/2 rounded-full bg-orange" />
        </div>

        <div className="mt-[33px] flex h-9 items-center justify-between px-[10px]">
          <button
            type="button"
            aria-label="Close studio"
            title="Close studio"
            onClick={() => router.push("/")}
            className={HEADER_BUTTON}
          >
            <MobileIconBack size={21} />
          </button>

          <div role="group" aria-label="Studio modes" className="flex h-9 items-center gap-1 rounded-full bg-panel-2 p-0.5">
            {STUDIO_MODES.map((item) => {
              const active = item.id === mode
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-label={item.label}
                  aria-pressed={active}
                  title={item.label}
                  onClick={() => selectMode(item.id)}
                  className={cn(
                    "flex h-8 w-[53.3px] items-center justify-center rounded-full",
                    active ? "bg-white text-[#0f1113]" : "text-fg",
                  )}
                >
                  {item.icon}
                </button>
              )
            })}
          </div>

          <button
            type="button"
            aria-label="Save project"
            title={dirty ? "Save project" : `Saved ${savedLabel}`}
            onClick={() => actions.save()}
            className={HEADER_BUTTON}
          >
            <MobileIconCloud size={18} />
          </button>
        </div>
      </header>

      <div className="relative flex min-h-0 flex-1 flex-col">
        <div className="relative mt-[7px] flex h-6 shrink-0">
          <div className="relative flex w-1/2 shrink-0 items-center">
            <button
              type="button"
              aria-label="Change display mode"
              onClick={() => updateUi({ timeMode: ui.timeMode === "time" ? "beats" : "time" })}
              className="h-6 -translate-y-[0.7px] pl-[7px] text-left text-[12px] leading-none font-medium tracking-[0.01em] tabular text-fg"
            >
              <span ref={mobileTimeDisplayElRef} suppressHydrationWarning>
                {timeMain}
              </span>
              <span ref={mobileTimeTenthsElRef} className="text-white/50" suppressHydrationWarning>
                {timeTenths}
              </span>
            </button>

            <button
              type="button"
              aria-label="Show or hide automation"
              aria-pressed={ui.automationVisible}
              onClick={() => updateUi({ automationVisible: !ui.automationVisible })}
              className="absolute left-[60px] top-[2px] flex h-[19px] w-8 items-center justify-center rounded-full bg-white/20 text-fg active:bg-white/30"
            >
              <MobileIconAutomation size={13} />
            </button>
          </div>

          <div className="relative min-w-0 flex-1 overflow-hidden">
            {bars.map((bar) => {
              const left = bar * barWidth
              const coveredByCycle = left >= cycleLeft - 0.5 && left <= cycleLeft + cycleWidth + 0.5
              if (coveredByCycle) return null
              return (
                <span key={`line-${bar}`} aria-hidden="true" className="absolute inset-y-0 w-px bg-fg-3" style={{ left }} />
              )
            })}

            {cycleWidth > 0 ? (
              <span
                aria-hidden="true"
                className="absolute inset-y-0 bg-brand/20"
                style={{ left: cycleLeft, width: cycleWidth }}
              />
            ) : null}

            {bars.map((bar) => (
              <div key={`bar-${bar}`} className="absolute inset-y-0" style={{ left: bar * barWidth, width: barWidth }}>
                <button
                  type="button"
                  aria-label={`Go to bar ${bar + 1}`}
                  onClick={() => actions.seek(bar * BEATS_PER_BAR)}
                  className="absolute inset-0"
                />
                {[1, 2, 3].map((beat) => (
                  <span
                    key={beat}
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-0 w-px bg-fg-3"
                    style={{ left: beat * pxPerBeat, height: RULER_TICK_HEIGHT }}
                  />
                ))}
              </div>
            ))}

            {/* Bar numbers stop short of the snap pill, like the capture. */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 right-[44px] overflow-hidden">
              {bars.map((bar) => (
                <span
                  key={`number-${bar}`}
                  className="absolute top-0 text-[10px] leading-none font-medium text-fg-2"
                  style={{ left: bar * barWidth + 3 }}
                >
                  {bar + 1}
                </span>
              ))}
            </div>
          </div>

          <button
            type="button"
            aria-label="Snap to grid"
            aria-pressed={doc.snap}
            onClick={() => dispatch({ type: "TOGGLE_SNAP" })}
            className={cn(
              "absolute right-1 top-[2px] z-10 flex h-5 w-8 items-center justify-center rounded-full bg-panel-2",
              doc.snap ? "text-fg" : "text-fg-3",
            )}
          >
            <MobileIconMagnet size={14.7} />
          </button>
        </div>

        <section aria-label="Tracks" className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {doc.tracks.map((item, index) => {
            const selected = item.id === doc.selectedTrackId
            const title = item.name || (item.kind === "voice" ? "Voice/Audio" : `Track ${index + 1}`)
            return (
              <div key={item.id} className={cn("flex h-[72px]", selected ? "bg-brand/20" : "bg-panel")}>
                <div className="relative w-1/2 shrink-0">
                  <button
                    type="button"
                    aria-label={`Select ${title}`}
                    aria-pressed={selected}
                    onClick={() => actions.selectTrack(item.id)}
                    className={cn(
                      "absolute left-[6px] top-[14px] flex size-11 items-center justify-center rounded-full",
                      selected ? "text-brand" : "text-fg-2",
                    )}
                  >
                    <MobileIconTrackMic size={23} />
                  </button>
                  <button
                    type="button"
                    aria-label={`Select ${title}`}
                    onClick={() => actions.selectTrack(item.id)}
                    className={cn(
                      "absolute left-[66px] top-[16px] max-w-[132px] truncate text-left text-[14px] leading-4 font-medium",
                      selected ? "text-brand" : "text-fg",
                    )}
                  >
                    {title}
                  </button>
                  <button
                    type="button"
                    aria-label={`${title} effects`}
                    title="Effects"
                    onClick={() => {
                      actions.selectTrack(item.id)
                      actions.openPanel("effects")
                    }}
                    className={cn(
                      "absolute left-[66px] top-[37px] flex h-5 items-center rounded-full px-[9.7px] text-fg active:bg-white/30",
                      selected ? "bg-white/20" : "bg-white/10",
                    )}
                  >
                    <MobileIconFx size={10} />
                  </button>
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
                  className="relative min-w-0 flex-1 overflow-hidden"
                >
                  {selected || ui.recordingTrackId === item.id ? (
                    <LiveRecordingWaveform
                      trackId={item.id}
                      recording={ui.recording}
                      recordingTrackId={ui.recordingTrackId}
                      startPx={(ui.recordingStartBeat ?? 0) * pxPerBeat}
                      color={item.color ?? TRACK_COLORS[index % TRACK_COLORS.length]}
                    />
                  ) : null}
                  {item.regions.map((region) => {
                    const asset = region.bufferId ? getAudio().assets.get(region.bufferId) : undefined
                    return (
                    <button
                      key={region.id}
                      type="button"
                      aria-label={`${region.name || title} clip`}
                      onClick={(event) => {
                        event.stopPropagation()
                        actions.selectRegion(item.id, region.id)
                      }}
                      className="absolute inset-y-2 flex min-w-8 items-center overflow-hidden rounded-md border-t-2 px-2 text-left text-[11px] text-white"
                      style={{
                        left: region.start * pxPerBeat,
                        width: Math.max(34, region.length * pxPerBeat),
                        backgroundColor: `${item.color ?? TRACK_COLORS[index % TRACK_COLORS.length]}66`,
                        borderTopColor: item.color ?? TRACK_COLORS[index % TRACK_COLORS.length],
                      }}
                    >
                      {asset ? (
                        <SavedClipWaveform
                          peaks={asset.peaks}
                          duration={asset.duration}
                          color={item.color ?? TRACK_COLORS[index % TRACK_COLORS.length]}
                        />
                      ) : null}
                      <span className="relative z-10 truncate">{region.name || title}</span>
                    </button>
                    )
                  })}
                </div>
              </div>
            )
          })}

          <button
            type="button"
            aria-label="Add track"
            title="Add track"
            onClick={() => setNewTrackOpen(true)}
            className="ml-1 mt-1 flex h-12 w-[calc(50%-8px)] items-center justify-center rounded-[9px] bg-panel-2 text-fg active:bg-panel-2/80"
          >
            <MobileIconPlus size={19} />
          </button>
        </section>

        <button
          type="button"
          aria-label="New track"
          title="New track"
          onClick={() => setNewTrackOpen(true)}
          className="absolute bottom-[24px] right-[16px] z-40 flex size-12 items-center justify-center rounded-full bg-panel-2 text-fg active:bg-panel-2/80"
        >
          <MobileIconNotePlus size={21} />
        </button>

        <div
          ref={mobilePlayheadElRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-1/2 z-30 w-0 will-change-transform [contain:layout_style]"
          style={{ transform: `translate3d(${playheadPx}px, 0, 0)` }}
        >
          <span className="absolute left-0 top-[18px] size-1.5 -translate-x-1/2 rounded-full bg-fg" />
          <span className="absolute bottom-[8px] left-0 top-[21px] w-px -translate-x-1/2 bg-fg" />
        </div>
      </div>

      {ui.panelOpen && ui.bottomTab === "effects" && selectedTrack ? (
        <div className="absolute inset-x-2 top-[12%] bottom-[146px] z-[60] min-h-0">
          <button type="button" onClick={actions.closePanel} className="absolute -top-8 right-1 rounded-full bg-panel px-3 py-1 text-[12px] text-fg shadow-lg">Close effects</button>
          <AirwindowsPanel track={selectedTrack} />
        </div>
      ) : null}

      <footer
        className="z-20 shrink-0 bg-ink"
        style={{ paddingBottom: "max(env(safe-area-inset-bottom), 40px)" } as CSSProperties}
      >
        <div className="relative h-9 px-2">
          <div className="flex h-9 w-[202px] items-center rounded-full bg-panel-2">
            <button
              type="button"
              aria-label="Microphone input"
              title="Microphone input"
              onClick={() => {
                void engine.acquireMic()
                void engine.refreshDevices()
              }}
              className="flex h-9 w-12 items-center justify-center rounded-full text-fg active:bg-white/10"
            >
              <MobileIconMic size={19} />
            </button>
            <button
              type="button"
              aria-label="Effects"
              title="Effects"
              onClick={() => actions.openPanel("effects")}
              className="flex h-9 w-[55px] items-center justify-center text-fg"
            >
              <MobileIconFx size={14} />
            </button>
            <button
              type="button"
              aria-label="AutoPitch"
              aria-pressed={ui.panelOpen && ui.bottomTab === "autopitch"}
              title="AutoPitch"
              onClick={() => actions.openPanel("autopitch")}
              className="flex h-9 min-w-0 flex-1 items-center gap-[6px] pl-[10.3px] text-fg"
            >
              <MobileIconAutoPitch size={18} />
              <span className="truncate text-[12px] leading-none font-medium">AutoPitch</span>
            </button>
          </div>

          <div className="absolute right-[2px] top-0 flex h-9 items-center">
            <button
              type="button"
              aria-label="Effects"
              title="Effects"
              onClick={() => actions.openPanel("effects")}
              className="flex size-11 items-center justify-center rounded-full text-fg active:bg-white/10"
            >
              <MobileIconWand size={22} />
            </button>
            <button
              type="button"
              aria-label="Monitoring headphones"
              aria-pressed={ui.monitoring}
              title="Monitoring"
              onClick={() => {
                const monitoring = !ui.monitoring
                updateUi({ monitoring })
                engine.setMonitoring(monitoring)
              }}
              className={cn(
                "flex size-11 items-center justify-center rounded-full active:bg-white/10",
                ui.monitoring ? "text-brand" : "text-fg",
              )}
            >
              <MobileIconHeadphones size={22} />
            </button>
          </div>
        </div>

        <div className="mt-[14px] flex h-11 items-center justify-between px-[6px]">
          <button
            type="button"
            aria-label="Track settings"
            title="Track settings"
            onClick={() => actions.openPanel("editor")}
            className={cn(TRANSPORT_BUTTON, "-translate-x-[0.8px] text-fg active:bg-white/10")}
          >
            <MobileIconSliders size={23} />
          </button>
          <button
            type="button"
            aria-label="Undo"
            title="Undo"
            disabled={state.past.length === 0}
            onClick={actions.undo}
            className={cn(
              TRANSPORT_BUTTON,
              "-translate-x-[1.9px]",
              state.past.length === 0 ? "text-white/30" : "text-fg active:bg-white/10",
            )}
          >
            <MobileIconUndo size={20} />
          </button>
          <button
            type="button"
            aria-label="Go to start"
            title="Go to start"
            onClick={actions.jumpToStart}
            className={cn(TRANSPORT_BUTTON, "-translate-x-[2.8px] text-fg active:bg-white/10")}
          >
            <MobileIconSkipBack size={18.7} />
          </button>
          <button
            type="button"
            aria-label={ui.recording ? "Stop recording" : "Start recording"}
            title={ui.recording ? "Stop recording" : "Start recording"}
            aria-pressed={ui.recording}
            onClick={actions.toggleRecord}
            className={cn(TRANSPORT_BUTTON, "-translate-x-[0.2px]")}
          >
            {ui.recording ? (
              <span className="flex size-11 items-center justify-center rounded-full border-2 border-brand">
                <span className="size-[18px] rounded-[4px] bg-brand" />
              </span>
            ) : (
              <span className="size-11 rounded-full bg-brand" />
            )}
          </button>
          <button
            type="button"
            aria-label={ui.playing ? "Pause" : "Play"}
            title={ui.playing ? "Pause" : "Play"}
            onClick={actions.togglePlay}
            className={cn(TRANSPORT_BUTTON, "translate-x-[3.9px] text-fg active:bg-white/10")}
          >
            {ui.playing ? <PauseGlyph /> : <MobileIconPlay size={21} />}
          </button>
          <button
            type="button"
            aria-label="Redo"
            title="Redo"
            disabled={state.future.length === 0}
            onClick={actions.redo}
            className={cn(
              TRANSPORT_BUTTON,
              "translate-x-[1.5px]",
              state.future.length === 0 ? "text-white/30" : "text-fg active:bg-white/10",
            )}
          >
            <MobileIconRedo size={20} />
          </button>
          <button
            type="button"
            aria-label="Toggle metronome"
            title="Metronome"
            aria-pressed={doc.metronome}
            onClick={() => dispatch({ type: "TOGGLE_METRONOME" })}
            className={cn(
              TRANSPORT_BUTTON,
              "-translate-x-[0.4px]",
              doc.metronome ? "text-green" : "text-fg",
              "active:bg-white/10",
            )}
          >
            <MobileIconMetronome size={20} />
          </button>
        </div>
      </footer>

      {notice ? (
        <div
          role="status"
          aria-live="polite"
          className="absolute bottom-[146px] left-1/2 z-[70] max-w-[calc(100%-32px)] -translate-x-1/2 rounded-full bg-fg px-4 py-2 text-center text-[13px] font-medium text-ink shadow-xl"
        >
          {notice}
        </div>
      ) : null}
      {ui.sideTab ? <SidePanel /> : null}
      {newTrackOpen ? <NewTrackSheet onClose={() => setNewTrackOpen(false)} /> : null}
    </main>
  )
}
