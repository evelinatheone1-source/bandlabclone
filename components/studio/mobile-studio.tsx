"use client"

import { useEffect, useState, type CSSProperties, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { cn } from "@/lib/utils"
import { useStudio } from "./studio-context"
import { SidePanel } from "./side-panel"
import type { Track } from "./studio-state"
import { DsButton } from "./official"
import { IconGlobe } from "./icons"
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
  MobileIconBack,
  MobileIconCloud,
  MobileIconHeadphones,
  MobileIconHex,
  MobileIconMetronome,
  MobileIconMic,
  MobileIconNotePlus,
  MobileIconPlay,
  MobileIconQuill,
  MobileIconRedo,
  MobileIconSkipBack,
  MobileIconSliders,
  MobileIconUndo,
  MobileIconWand,
  MobileIconWave,
} from "./mobile-icons"
import { MobileSheet, type MobileSheetTab } from "./mobile/mobile-sheet"
import { MobileTimeline } from "./mobile/mobile-timeline"
import { MobileRecordingView } from "./mobile/mobile-recording-view"
import { MobileAutoPitch } from "./mobile/mobile-autopitch"
import { AutoPitchGlyphIcon } from "./mobile/autopitch-icons"
import { autoPitchPreset } from "./mobile/autopitch-presets"
import { MobileFxChain } from "./mobile/mobile-fx-chain"
import { MobilePresetLibrary } from "./mobile/mobile-preset-library"
import { useFxLibrary } from "./mobile/fx-library"
import type { FxTabId } from "./mobile/fx-presets"
import { PresetCover } from "./mobile/fx-controls"
import { TRANSPORT_CENTERS } from "./mobile/geometry"

// The phone studio is a 1:1 copy of the BandLab iOS studio screen: every spacing,
// colour and icon below is measured from that capture (px values are CSS px there).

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
    <div className="fixed inset-0 z-[100] flex items-end bg-black/70" role="presentation" onClick={onClose}>
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="mobile-new-track-title"
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[calc(100dvh-20px)] w-full flex-col rounded-t-[26px] bg-panel px-6 pt-3 pb-[max(env(safe-area-inset-bottom),16px)] shadow-[0_-16px_50px_rgba(0,0,0,0.5)]"
      >
        <div aria-hidden="true" className="mx-auto mb-4 h-1 w-12 shrink-0 rounded-full bg-fg-3" />
        <div className="mb-3 flex shrink-0 items-center justify-between gap-4">
          <h2 id="mobile-new-track-title" className="text-[26px] leading-tight font-semibold text-fg">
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
                  <span className="text-[16px] leading-5 font-semibold text-fg">{choice.title}</span>
                  <span className="text-[14px] leading-5 text-fg-2">{choice.description}</span>
                </span>
                {choice.title === "Virtual Instruments" || choice.title === "Sampler" || choice.title === "Drum Machine" ? (
                  <span className="ml-auto rounded bg-panel-2 px-1.5 py-0.5 text-[11px] leading-4 font-bold text-fg">MIDI</span>
                ) : null}
              </button>
            ))}
          </div>

          <h3 className="mt-2 mb-1 text-[19px] leading-6 font-semibold text-fg">Discover</h3>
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
                  <span className="text-[16px] leading-5 font-semibold text-fg">{choice.title}</span>
                  <span className="text-[14px] leading-5 text-fg-2">{choice.description}</span>
                </span>
                {choice.title === "SongStarter" ? (
                  <span className="rounded bg-blue px-1.5 py-0.5 text-[11px] leading-4 font-bold text-white">AI</span>
                ) : null}
              </button>
            ))}
          </div>
        </div>

        <div className="grid shrink-0 grid-cols-3 gap-2 pt-3">
          {/* A real file input laid over the tile: iOS Safari only opens the picker from a direct tap. */}
          <label className="relative flex min-h-[72px] cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-2xl bg-panel-2 text-fg active:bg-elev-3">
            <IconNotePlus size={24} />
            <span className="text-[14px] font-semibold">Import</span>
            <input
              type="file"
              accept="audio/*,.mp3,.m4a,.mp4,.wav,.aac,.ogg,.oga,.opus,.flac,.aif,.aiff,.caf,.webm"
              multiple
              aria-label="Import audio files"
              onChange={(event) => {
                const files = Array.from(event.target.files ?? [])
                event.target.value = ""
                onClose()
                if (files.length) void actions.importFiles(files)
              }}
              className="absolute inset-0 size-full cursor-pointer opacity-0"
            />
          </label>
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
  { id: "mastering", label: "Mastering", icon: <MobileIconHex size={24} /> },
] as const

type StudioMode = (typeof STUDIO_MODES)[number]["id"]

const HEADER_BUTTON = "flex size-11 shrink-0 items-center justify-center rounded-full text-fg active:bg-white/10"
const TRANSPORT_BUTTON = "flex size-11 shrink-0 items-center justify-center rounded-full"

interface TransportItem {
  key: string
  label: string
  onPress: () => void
  content: ReactNode
  className: string
  disabled?: boolean
  pressed?: boolean
}

export function MobileStudio() {
  const { doc, state, ui, dispatch, actions, dirty, savedLabel, notice, engine, showNotice, updateUi } = useStudio()
  const router = useRouter()
  const fx = useFxLibrary()
  const [newTrackOpen, setNewTrackOpen] = useState(false)
  const [mode, setMode] = useState<StudioMode>("audio")
  const [sheet, setSheet] = useState<MobileSheetTab | null>(null)
  const [fxOpen, setFxOpen] = useState(false)
  const [chainPresetId, setChainPresetId] = useState<string | null>(null)
  const [libraryDialog, setLibraryDialog] = useState<"refine" | null>(null)
  const [libraryTab, setLibraryTab] = useState<FxTabId>("new")

  const track = doc.tracks.find((candidate) => candidate.id === doc.selectedTrackId) ?? doc.tracks[0]
  const autoPitchOn = Boolean(track?.autopitch.enabled && track.autopitch.amount > 0)
  const autoPitch = autoPitchPreset(track?.autopitchPresetId)
  const recordingView = ui.recording || ui.recordingViewTrackId !== null

  // Recording takes over the whole middle of the studio: panels and pickers step aside.
  useEffect(() => {
    if (!ui.recording) return
    setSheet(null)
    setFxOpen(false)
    setChainPresetId(null)
    setNewTrackOpen(false)
    actions.closePanel()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ui.recording])

  const openSheet = (tab: MobileSheetTab) => {
    if (ui.recording) return
    if (ui.recordingViewTrackId) updateUi({ recordingViewTrackId: null })
    setFxOpen(false)
    setSheet(tab)
    actions.openPanel(tab)
  }

  const closeSheet = () => {
    setSheet(null)
    actions.closePanel()
  }

  const openFx = () => {
    if (ui.recording) return
    if (ui.recordingViewTrackId) updateUi({ recordingViewTrackId: null })
    if (sheet) {
      setSheet(null)
      actions.closePanel()
    }
    setFxOpen(true)
  }

  const selectMode = (next: StudioMode) => {
    setMode(next)
    if (next === "edit") openSheet("editor")
    else if (next === "mastering") actions.setSideTab("mastering")
    else if (sheet) closeSheet()
  }

  const recording = ui.recording
  const transport: TransportItem[] = [
    {
      key: "settings",
      label: "Track settings",
      onPress: () => openSheet("editor"),
      disabled: recording,
      content: <MobileIconSliders size={23} />,
      className: recording ? "text-white/25" : "text-fg active:bg-white/10",
    },
    {
      key: "undo",
      label: "Undo",
      onPress: actions.undo,
      disabled: recording || state.past.length === 0,
      content: <MobileIconUndo size={20} />,
      className: recording || state.past.length === 0 ? "text-white/25" : "text-fg active:bg-white/10",
    },
    {
      key: "start",
      label: "Go to start",
      onPress: actions.jumpToStart,
      disabled: recording,
      content: <MobileIconSkipBack size={18} />,
      className: recording ? "text-white/25" : "text-fg active:bg-white/10",
    },
    {
      key: "record",
      label: recording ? "Stop recording" : "Start recording",
      onPress: actions.toggleRecord,
      pressed: recording,
      content: recording ? (
        <span className="flex size-11 items-center justify-center rounded-full bg-brand">
          <span className="size-[17px] rounded-[5px] bg-[#8c1610]" />
        </span>
      ) : (
        <span className="size-11 rounded-full bg-brand" />
      ),
      className: "",
    },
    {
      key: "play",
      label: ui.playing ? "Pause" : "Play",
      onPress: actions.togglePlay,
      disabled: recording,
      content: ui.playing ? <PauseGlyph /> : <MobileIconPlay size={19.7} />,
      className: recording ? "text-white/25" : "text-fg active:bg-white/10",
    },
    {
      key: "redo",
      label: "Redo",
      onPress: actions.redo,
      disabled: recording || state.future.length === 0,
      content: <MobileIconRedo size={20} />,
      className: recording || state.future.length === 0 ? "text-white/25" : "text-fg active:bg-white/10",
    },
    {
      key: "metronome",
      label: doc.metronome ? "Turn metronome off" : "Turn metronome on",
      onPress: () => dispatch({ type: "TOGGLE_METRONOME" }),
      disabled: recording,
      pressed: doc.metronome,
      content: <MobileIconMetronome size={20} />,
      className: cn(doc.metronome ? "text-green" : recording ? "text-white/25" : "text-fg", "active:bg-white/10"),
    },
  ]

  return (
    <main
      className="relative flex h-full min-h-0 w-full flex-col overflow-hidden bg-ink text-fg select-none"
      style={{ fontFamily: '"BandLab Sans", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif' }}
    >
      <header className="relative shrink-0" style={{ height: 112 }}>
        <span aria-hidden="true" className="absolute top-[29.3px] left-[55.3%] size-[7px] -translate-x-1/2 rounded-full bg-[#ff8d28]" />

        <button
          type="button"
          aria-label="Close studio"
          title="Close studio"
          onClick={() => router.push("/")}
          className={cn(HEADER_BUTTON, "absolute top-[64.8px] left-[10px]")}
        >
          <MobileIconBack size={21} />
        </button>

        <div
          role="group"
          aria-label="Studio modes"
          className="absolute top-[69px] left-1/2 flex h-9 w-[172px] -translate-x-1/2 items-center gap-1 rounded-full bg-panel-2 p-[2px]"
        >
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
                  active ? "bg-white text-panel-2" : "text-fg active:bg-white/10",
                )}
              >
                {item.icon}
              </button>
            )
          })}
        </div>

        <button
          type="button"
          aria-label="Publish track"
          title={ui.saving ? "Publishing..." : "Publish track"}
          disabled={ui.saving}
          onClick={() => actions.save(true)}
          className={cn(
            HEADER_BUTTON,
            "absolute top-[64.8px] right-[50px] text-blue disabled:opacity-50",
            ui.saving && "animate-pulse",
          )}
        >
          <IconGlobe size={18} />
        </button>

        <button
          type="button"
          aria-label={dirty ? "Save project" : "Project saved"}
          title={dirty ? "Save project" : `Saved ${savedLabel}`}
          onClick={() => actions.save()}
          disabled={ui.saving}
          className={cn(HEADER_BUTTON, "absolute top-[64.8px] right-[6px]", ui.saving && "animate-pulse")}
        >
          <MobileIconCloud size={18} />
        </button>
      </header>

      <div className="relative flex min-h-0 flex-1 flex-col">
        {recordingView ? (
          <MobileRecordingView onClose={() => updateUi({ recordingViewTrackId: null })} />
        ) : sheet === "autopitch" ? (
          <MobileAutoPitch onClose={closeSheet} />
        ) : (
          <MobileTimeline onAddTrack={() => setNewTrackOpen(true)} onOpenSheet={openSheet} onOpenFx={openFx} />
        )}
        {fxOpen ? (
          <MobilePresetLibrary
            fx={fx}
            tab={libraryTab}
            onTabChange={setLibraryTab}
            startDialog={libraryDialog}
            onStartDialogConsumed={() => setLibraryDialog(null)}
            onClose={() => setFxOpen(false)}
            onOpenChain={(presetId) => {
              setLibraryTab("mine")
              setFxOpen(false)
              setChainPresetId(presetId)
            }}
          />
        ) : null}
      </div>

      <footer
        className="relative z-10 shrink-0 bg-ink"
        style={{ paddingBottom: "max(env(safe-area-inset-bottom), 40px)" } as CSSProperties}
      >
        <div className="relative mt-[8.3px] h-[35.7px]">
          <div className="absolute top-0 left-[18.7px] h-full w-[188px] rounded-full bg-panel-2">
            <button
              type="button"
              aria-label="Microphone input"
              title="Microphone input"
              disabled={recording}
              onClick={() => {
                void engine.acquireMic()
                void engine.refreshDevices()
              }}
              className={cn(
                "absolute top-0 left-0 flex h-full w-[44px] items-center justify-center rounded-full",
                autoPitchOn ? "bg-white text-[#0f1113]" : "text-fg active:bg-white/10",
                recording && "opacity-40",
              )}
            >
              <MobileIconMic size={18.5} />
            </button>
            <button
              type="button"
              aria-label="Effects presets"
              title="Effects"
              disabled={recording}
              onClick={openFx}
              className={cn("absolute top-[2px] left-[52px] h-[31.7px] w-[28px] rounded-[7px] active:opacity-80", recording && "opacity-40")}
            >
              <PresetCover
                src={fx.active.cover}
                className="pointer-events-none h-[28px] w-[28px] rounded-[7px] object-cover"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-[1px] -left-[0.5px] flex h-[14px] w-[26px] items-center justify-center rounded-full bg-white text-[10px] leading-none font-bold tracking-[0.01em] text-[#0f1113] italic"
              >
                FX
              </span>
            </button>
            <button
              type="button"
              aria-label="AutoPitch"
              aria-pressed={sheet === "autopitch"}
              title="AutoPitch"
              disabled={recording}
              onClick={() => (sheet === "autopitch" ? closeSheet() : openSheet("autopitch"))}
              className={cn(
                "absolute top-0 right-[2px] left-[86px] flex h-full items-center gap-[6px] rounded-full pr-2 pl-[8px] active:opacity-85",
                sheet === "autopitch" ? "bg-white text-[#0f1113]" : "text-fg",
                recording && "opacity-40",
              )}
            >
              <span className="relative flex size-[20px] shrink-0 items-center justify-center">
                {autoPitch ? (
                  <AutoPitchGlyphIcon name={autoPitch.glyph} size={18} strokeWidth={1.9} />
                ) : (
                  <MobileIconAutoPitch size={18} />
                )}
                {autoPitchOn ? (
                  <span
                    className={cn(
                      "pointer-events-none absolute -top-[9px] -left-[5px] rounded-full px-[4px] text-[8px] leading-[12px] font-bold",
                      sheet === "autopitch" ? "bg-[#0f1113] text-white" : "bg-white text-[#0f1113]",
                    )}
                  >
                    On
                  </span>
                ) : null}
              </span>
              <span className="text-[12px] leading-none font-semibold whitespace-nowrap">AutoPitch</span>
            </button>
          </div>

          <div className="absolute top-[-4px] right-[2px] flex h-11 items-center">
            <button
              type="button"
              aria-label="Effects"
              title="Effects"
              onClick={openFx}
              className="flex size-11 items-center justify-center rounded-full text-fg active:bg-white/10"
            >
              <MobileIconWand size={21} />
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
                ui.monitoring ? "text-green" : "text-fg",
              )}
            >
              <MobileIconHeadphones size={21} />
            </button>
          </div>
        </div>

        <div className="relative mt-[14.2px] h-11">
          {transport.map((item, index) => (
            <button
              key={item.key}
              type="button"
              aria-label={item.label}
              title={item.label}
              aria-pressed={item.pressed}
              disabled={item.disabled}
              onClick={item.onPress}
              className={cn(TRANSPORT_BUTTON, "absolute top-0 -translate-x-1/2", item.className)}
              style={{ left: TRANSPORT_CENTERS[index] }}
            >
              {item.content}
            </button>
          ))}
        </div>
      </footer>

      {notice ? (
        <div
          role="status"
          aria-live="polite"
          className="absolute bottom-[150px] left-1/2 z-[70] max-w-[calc(100%-32px)] -translate-x-1/2 rounded-full bg-fg px-4 py-2 text-center text-[13px] font-medium text-ink shadow-xl"
        >
          {notice}
        </div>
      ) : null}
      {ui.sideTab ? <SidePanel /> : null}
      {sheet && sheet !== "autopitch" ? (
        <MobileSheet tab={sheet} onClose={closeSheet} onSwitchTab={setSheet} onOpenFx={openFx} />
      ) : null}
      {chainPresetId ? (
        <MobileFxChain
          fx={fx}
          presetId={chainPresetId}
          onBack={() => {
            setChainPresetId(null)
            setFxOpen(true)
          }}
          onRefine={() => {
            setChainPresetId(null)
            setLibraryDialog("refine")
            setFxOpen(true)
          }}
        />
      ) : null}
      {newTrackOpen ? <NewTrackSheet onClose={() => setNewTrackOpen(false)} /> : null}
    </main>
  )
}
