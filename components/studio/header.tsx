"use client"

import Link from "next/link"
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react"
import { cn } from "@/lib/utils"
import { METRONOME_SOUNDS, type MetronomeSoundId } from "@/lib/bandlab-official"
import {
  BandLabLogo,
  IconBell,
  IconChevronDown,
  IconChevronRight,
  IconCloudUpload,
  IconCrown,
  IconEdit,
  IconGlobe,
  IconMastering,
  IconMenu,
  IconMetronome,
  IconMusicalTyping,
  IconPlay,
  IconRedo,
  IconRepeat,
  IconScreenRecord,
  IconSkipBack,
  IconSliderThumb,
  IconUndo,
  IconUsersAdd,
  IconVolumeBar,
} from "./icons"
import { useStudio } from "./studio-context"
import {
  formatBarsBeats,
  formatDb,
  formatTime,
  keyLabel,
  masterDbToPercent,
  masterPercentToDb,
} from "./studio-state"

const PILL_BUTTON =
  "flex h-10 items-center justify-center bg-elev-2 text-fg transition-colors hover:bg-elev-3 disabled:cursor-default disabled:bg-elev disabled:text-fg-4 disabled:hover:bg-elev"

const ICON_CIRCLE =
  "relative flex size-10 shrink-0 items-center justify-center rounded-full bg-elev-2 text-fg transition-colors hover:bg-elev-3"

function PauseIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
      <rect x="4.5" y="3.5" width="4" height="13" rx="1.2" fill="currentColor" />
      <rect x="11.5" y="3.5" width="4" height="13" rx="1.2" fill="currentColor" />
    </svg>
  )
}

function MasterVolume() {
  const { doc, dispatch } = useStudio()
  const trackRef = useRef<HTMLDivElement>(null)
  const draggingRef = useRef(false)
  const percent = masterDbToPercent(doc.masterVolumeDb)

  const applyFromClientX = (clientX: number) => {
    const el = trackRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width))
    const db = Math.round(masterPercentToDb(ratio) * 10) / 10
    dispatch({ type: "SET_MASTER_VOLUME", db, mergeKey: "master-volume" })
  }

  return (
    <div className="flex items-center gap-2">
      <IconVolumeBar size={16} className="shrink-0 text-fg" />
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label="Master volume"
        aria-valuemin={-60}
        aria-valuemax={6}
        aria-valuenow={Math.round(doc.masterVolumeDb)}
        aria-valuetext={formatDb(doc.masterVolumeDb)}
        className="relative h-10 w-[96px] cursor-pointer touch-none select-none"
        onPointerDown={(event: ReactPointerEvent<HTMLDivElement>) => {
          event.preventDefault()
          event.currentTarget.setPointerCapture(event.pointerId)
          draggingRef.current = true
          applyFromClientX(event.clientX)
        }}
        onPointerMove={(event) => {
          if (draggingRef.current) applyFromClientX(event.clientX)
        }}
        onPointerUp={(event) => {
          if (!draggingRef.current) return
          draggingRef.current = false
          event.currentTarget.releasePointerCapture(event.pointerId)
          dispatch({ type: "END_MERGE" })
        }}
        onPointerCancel={() => {
          draggingRef.current = false
          dispatch({ type: "END_MERGE" })
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight" || event.key === "ArrowUp") {
            event.preventDefault()
            dispatch({
              type: "SET_MASTER_VOLUME",
              db: Math.min(6, Math.round((doc.masterVolumeDb + 0.5) * 10) / 10),
              mergeKey: "master-volume",
            })
          } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
            event.preventDefault()
            dispatch({
              type: "SET_MASTER_VOLUME",
              db: Math.max(-60, Math.round((doc.masterVolumeDb - 0.5) * 10) / 10),
              mergeKey: "master-volume",
            })
          }
        }}
      >
        <span className="absolute left-0 right-0 top-[15px] h-[2px] rounded-full bg-elev-2" />
        <span className="absolute left-0 right-0 top-[23px] h-[2px] rounded-full bg-elev-2" />
        <IconSliderThumb
          size={28}
          className="pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
          style={{ left: `${percent * 100}%` }}
        />
      </div>
      <span className="w-[58px] shrink-0 whitespace-nowrap text-[14px] text-fg tabular">
        {formatDb(doc.masterVolumeDb)}
      </span>
    </div>
  )
}

function ProjectName() {
  const { doc, dispatch } = useStudio()
  const [draft, setDraft] = useState<string | null>(null)
  const value = draft ?? (doc.name === "New Project" ? "" : doc.name)

  const commit = () => {
    if (draft === null) return
    const next = draft.trim()
    dispatch({ type: "SET_PROJECT_NAME", name: next || "New Project" })
    setDraft(null)
  }

  return (
    <div className="group pointer-events-auto relative w-[468px] min-w-[160px] max-w-[calc(100%-600px)]">
      <input
        type="text"
        aria-label="Project name"
        placeholder="New Project"
        maxLength={80}
        value={value}
        onChange={(event) => {
          setDraft(event.target.value)
          if (!event.target.value.trim()) dispatch({ type: "SET_PROJECT_NAME", name: "New Project" })
        }}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault()
            event.currentTarget.blur()
          } else if (event.key === "Escape") {
            setDraft(null)
            event.currentTarget.blur()
          }
        }}
        className="h-8 w-full rounded-full bg-transparent px-8 text-center text-[16px] text-fg outline-none placeholder:text-fg-3 focus-visible:bg-elev focus-visible:ring-1 focus-visible:ring-ring"
      />
      <IconEdit
        size={16}
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-fg-3 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
      />
    </div>
  )
}

function BpmField() {
  const { doc, dispatch } = useStudio()
  const [draft, setDraft] = useState("")
  const inputRef = useRef<HTMLInputElement>(null)

  const commit = () => {
    const parsed = Number.parseInt(draft, 10)
    if (Number.isFinite(parsed)) dispatch({ type: "SET_BPM", bpm: parsed })
    setDraft("")
  }

  return (
    <div
      className="flex h-10 w-24 items-center justify-center gap-1 px-3"
      title="Tempo"
      onClick={() => inputRef.current?.focus()}
    >
      <input
        ref={inputRef}
        inputMode="numeric"
        aria-label="Tempo in beats per minute"
        maxLength={3}
        value={draft}
        onChange={(event) => setDraft(event.target.value.replace(/[^0-9]/g, "").slice(0, 3))}
        onFocus={(event) => {
          setDraft(String(doc.bpm))
          event.currentTarget.select()
        }}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur()
          if (event.key === "Escape") {
            setDraft("")
            event.currentTarget.blur()
          }
        }}
        className="w-[34px] bg-transparent text-right text-[16px] text-fg outline-none tabular"
      />
      <span className="text-[14px] text-fg-3">bpm</span>
    </div>
  )
}

function MetronomeMenu() {
  const { doc, dispatch, getAudio } = useStudio()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      event.stopPropagation()
      setOpen(false)
    }
    window.addEventListener("pointerdown", onPointerDown)
    window.addEventListener("keydown", onKeyDown, true)
    return () => {
      window.removeEventListener("pointerdown", onPointerDown)
      window.removeEventListener("keydown", onKeyDown, true)
    }
  }, [open])

  const choose = (sound: MetronomeSoundId) => {
    dispatch({ type: "SET_METRONOME_SOUND", sound })
    setOpen(false)
    const audio = getAudio()
    void audio.prepareMetronome(sound).then(() => audio.click(true, sound))
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        title="Metronome Settings"
        aria-label="Metronome Settings"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className={cn(PILL_BUTTON, "w-[25px] rounded-none px-0", open && "bg-elev-3")}
      >
        <IconChevronDown size={16} className={cn("transition-transform", open && "rotate-180")} />
      </button>
      {open ? (
        <div
          role="menu"
          aria-label="Metronome sound"
          className="absolute left-0 top-[44px] z-[75] w-[212px] rounded-xl border border-line bg-panel p-1.5 shadow-[0_16px_40px_rgba(0,0,0,0.55)]"
        >
          <span className="block px-2.5 pb-1 pt-1.5 text-[12px] font-medium text-fg-3">Click sound</span>
          {METRONOME_SOUNDS.map((sound) => {
            const selected = doc.metronomeSound === sound.id
            return (
              <button
                key={sound.id}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                onClick={() => choose(sound.id)}
                className={cn(
                  "flex h-9 w-full items-center justify-between rounded-lg px-2.5 text-left text-[14px] transition-colors",
                  selected ? "bg-elev-2 text-fg" : "text-fg-2 hover:bg-elev hover:text-fg",
                )}
              >
                {sound.label}
                {selected ? <span aria-hidden="true" className="size-2 rounded-full bg-blue" /> : null}
              </button>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}

export function StudioHeader() {
  const { state, doc, dispatch, ui, updateUi, actions, dirty, savedLabel, timeDisplayElRef } = useStudio()

  const timeText =
    ui.timeMode === "time"
      ? formatTime((doc.playhead * 60) / doc.bpm)
      : formatBarsBeats(doc.playhead)

  return (
    <header className="flex shrink-0 flex-col gap-2 px-3 py-2.5">
      <div className="relative flex h-10 items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Studio menu"
            className="-ml-2 flex size-9 items-center justify-center rounded-full text-fg transition-colors hover:bg-elev-2"
          >
            <IconMenu size={24} />
          </button>
          <Link href="/" aria-label="Back to BandLab home" className="flex items-center rounded-full">
            <BandLabLogo className="text-fg" />
          </Link>
          <button
            type="button"
            aria-label="Get Membership"
            className="flex h-[26px] items-center gap-1 rounded-full bg-amber px-3 text-[14px] font-medium text-ink transition-opacity hover:opacity-90"
          >
            Get
            <IconCrown size={14} />
          </button>
        </div>

        <div className="pointer-events-none absolute inset-x-0 top-0 flex h-10 justify-center">
          <div className="flex w-full justify-center">
            <ProjectName />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            title="Version History"
            aria-label="Version History"
            onClick={() => actions.setSideTab("history")}
            className="flex h-8 min-w-[62px] items-center justify-end whitespace-nowrap rounded-full px-1 text-right text-[12px] leading-4 transition-colors hover:bg-elev max-[1159px]:hidden"
          >
            {ui.saving ? (
              <span className="studio-spinner" role="status" aria-label="Saving" />
            ) : (
              <span aria-live="polite">
                <span className="block text-fg-3">Last Saved</span>
                <span className="block text-fg">{savedLabel}</span>
              </span>
            )}
          </button>
          <button
            type="button"
            title="Save (⌘ + S)"
            disabled={!dirty || ui.saving}
            onClick={() => actions.save()}
            className={cn(
              "flex h-10 items-center gap-2 rounded-full px-3 text-[16px] font-medium transition-colors",
              dirty && !ui.saving
                ? "bg-elev-2 text-fg hover:bg-elev-3"
                : "bg-elev text-fg-4",
            )}
          >
            <IconCloudUpload size={16} />
            Save
          </button>
          <button
            type="button"
            title="Publish"
            onClick={() => actions.save(true)}
            className="flex h-10 items-center gap-2 rounded-full bg-fg px-3 text-[16px] font-medium text-ink transition-colors hover:bg-fg-2"
          >
            <IconGlobe size={16} />
            Publish
          </button>
        </div>
      </div>

      <div className="flex h-10 items-center">
        <div className="flex items-center">
          <div className="flex items-center">
            <button
              type="button"
              title="Undo (⌘ + Z)"
              aria-label="Undo"
              disabled={state.past.length === 0}
              onClick={actions.undo}
              className={cn(PILL_BUTTON, "w-11 rounded-l-full")}
            >
              <IconUndo size={20} />
            </button>
            <button
              type="button"
              title="Redo (⌘ + Shift + Z)"
              aria-label="Redo"
              disabled={state.future.length === 0}
              onClick={actions.redo}
              className={cn(PILL_BUTTON, "w-[45px] rounded-r-full")}
            >
              <IconRedo size={20} />
            </button>
          </div>

          <button
            type="button"
            aria-label="Toggle Musical Typing"
            aria-pressed={ui.musicalTyping}
            title="Toggle Musical Typing (⌘ + K)"
            onClick={() => updateUi({ musicalTyping: !ui.musicalTyping })}
            className={cn(
              "ml-7 flex size-8 shrink-0 items-center justify-center rounded-full bg-elev-2 transition-colors hover:bg-elev-3 max-[1279px]:hidden",
              ui.musicalTyping ? "text-blue" : "text-fg-3",
            )}
          >
            <IconMusicalTyping size={24} />
          </button>

          <div className="ml-7 flex items-center">
            <button
              type="button"
              title="Enable Metronome (M)"
              aria-label="Enable Metronome"
              aria-pressed={doc.metronome}
              onClick={() => dispatch({ type: "TOGGLE_METRONOME" })}
              className={cn(PILL_BUTTON, "w-12 rounded-l-full pl-4 pr-3", doc.metronome && "text-blue")}
            >
              <IconMetronome size={20} />
            </button>
            <MetronomeMenu />
            <BpmField />
            <div
              className="flex h-10 w-[66px] items-center justify-center gap-1.5 rounded-r-full bg-elev-2 text-[16px] text-fg"
              title="Time signature"
            >
              <span>4</span>
              <span className="text-fg-3">/</span>
              <span>4</span>
            </div>
          </div>

          <button
            type="button"
            title="Key signature"
            aria-label="Key signature"
            onClick={() => dispatch({ type: "SET_KEY", root: doc.keyRoot + 1 })}
            className="ml-3 flex h-10 w-[100px] shrink-0 items-center justify-center rounded-full bg-elev-2 text-[16px] text-fg transition-colors hover:bg-elev-3 max-[1439px]:hidden"
          >
            {keyLabel(doc.keyRoot, doc.scale)}
          </button>
        </div>

        <div className="mx-auto flex items-center">
          <button
            type="button"
            title={ui.playing ? "Pause (Space)" : "Play (Space)"}
            aria-label={ui.playing ? "Pause" : "Play"}
            onClick={actions.togglePlay}
            className={cn(PILL_BUTTON, "w-12 rounded-l-full pl-4 pr-3")}
          >
            {ui.playing ? <PauseIcon /> : <IconPlay size={20} />}
          </button>
          <button
            type="button"
            title="Set Playhead to Beginning of Project (Enter or Return)"
            aria-label="Set playhead to beginning of project"
            onClick={() => (ui.playing ? actions.stop() : actions.jumpToStart())}
            className={cn(PILL_BUTTON, "w-[46px]")}
          >
            <IconSkipBack size={20} />
          </button>
          <button
            type="button"
            title="Start Recording (R)"
            aria-label="Start Recording"
            aria-pressed={ui.recording}
            onClick={actions.toggleRecord}
            className={cn(PILL_BUTTON, "w-11")}
          >
            <span
              className={cn(
                "flex size-[18px] items-center justify-center rounded-full bg-brand",
                ui.recording && "studio-rec-pulse",
              )}
            >
              <span
                className={cn(
                  "size-2 rounded-full bg-black/25",
                  ui.recording && "rounded-[1.5px]",
                )}
              />
            </span>
          </button>
          <button
            type="button"
            title="Cycle (C)"
            aria-label="Toggle Cycle"
            aria-pressed={doc.cycle}
            onClick={() => dispatch({ type: "TOGGLE_CYCLE" })}
            className={cn(PILL_BUTTON, "w-[46px]", doc.cycle && "text-blue")}
          >
            <IconRepeat size={20} />
          </button>
          <button
            type="button"
            title="Change Display Mode"
            onClick={() => updateUi({ timeMode: ui.timeMode === "time" ? "beats" : "time" })}
            className="flex h-10 w-[124px] items-center justify-center rounded-r-full bg-elev-2 px-3 text-fg transition-colors hover:bg-elev-3"
          >
            <span ref={timeDisplayElRef} className="w-full text-center text-[18px] tabular" suppressHydrationWarning>
              {timeText}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            title="Mastering"
            onClick={() => actions.setSideTab("mastering")}
            aria-pressed={ui.sideTab === "mastering"}
            className="flex h-10 w-[162px] shrink-0 items-center gap-2.5 rounded-full bg-elev-2 px-3 text-left text-fg transition-colors hover:bg-elev-3 max-[1279px]:w-11 max-[1279px]:justify-center max-[1279px]:px-0"
          >
            <IconMastering size={24} className="shrink-0" />
            <span className="flex min-w-0 flex-col max-[1279px]:hidden">
              <span className="truncate text-[13px] font-medium leading-4">Mastering</span>
              <span className="flex items-center gap-0.5 text-[12px] leading-4 text-fg-2">
                Select Preset
                <IconChevronRight size={12} />
              </span>
            </span>
          </button>

          <div className="mr-1.5 max-[1159px]:hidden">
            <MasterVolume />
          </div>

          <button
            type="button"
            aria-label="Record Video"
            title="Record Video"
            aria-pressed={ui.screenRecording}
            onClick={() => updateUi({ screenRecording: !ui.screenRecording })}
            className={cn(ICON_CIRCLE, ui.screenRecording && "text-blue")}
          >
            <IconScreenRecord size={22} />
            <span
              aria-hidden="true"
              className="absolute right-1.5 top-0.5 size-2 rounded-full bg-blue"
            />
          </button>
          <button type="button" aria-label="Invite" title="Invite" className={ICON_CIRCLE}>
            <IconUsersAdd size={16} />
          </button>
          <button type="button" aria-label="Notifications" title="Notifications" className={ICON_CIRCLE}>
            <IconBell size={20} />
            <span
              aria-hidden="true"
              className="absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full bg-brand text-[10px] font-semibold leading-none text-white"
            >
              4
            </span>
          </button>
        </div>
      </div>
    </header>
  )
}
