"use client"

import Link from "next/link"
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react"
import { cn } from "@/lib/utils"
import { METRONOME_SOUNDS, type MetronomeSoundId } from "@/lib/bandlab-official"
import { BunnifyWordmark } from "@/components/brand/bunnify-wordmark"
import {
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
import { DsButton, DsIconButton, MixEditorButton, RecordButton } from "./official"
import { useStudio } from "./studio-context"
import {
  formatBarsBeats,
  formatDb,
  formatTime,
  keyLabel,
  masterDbToPercent,
  masterPercentToDb,
} from "./studio-state"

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
    <div className="mix-editor-toolbar-volume">
      <IconVolumeBar size={16} />
      <div className="mix-editor-toolbar-volume-slider-container">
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
      </div>
      <div className="mix-editor-master-volume-value typography-footnote-regular tabular">
        {formatDb(doc.masterVolumeDb)}
      </div>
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
    <div className="mix-editor-header-project">
      <div className="mix-editor-header-project-name">
        <input
          id="studio-project-name-input"
          type="text"
          aria-label="Project name"
          placeholder="New Project"
          maxLength={100}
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
        />
        <IconEdit size={16} />
      </div>
    </div>
  )
}

function BpmField() {
  const { doc, dispatch } = useStudio()
  const [draft, setDraft] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const commit = () => {
    const parsed = Number.parseInt(draft ?? "", 10)
    if (Number.isFinite(parsed)) dispatch({ type: "SET_BPM", bpm: parsed })
    setDraft(null)
  }

  return (
    <div className="mix-editor-button" title="Tempo" onClick={() => inputRef.current?.focus()}>
      <div className="mix-editor-toolbar-beats">
        <input
          ref={inputRef}
          inputMode="numeric"
          aria-label="Tempo in beats per minute"
          maxLength={3}
          value={draft ?? String(doc.bpm)}
          onChange={(event) => setDraft(event.target.value.replace(/[^0-9]/g, "").slice(0, 3))}
          onFocus={(event) => {
            setDraft(String(doc.bpm))
            event.currentTarget.select()
          }}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur()
            if (event.key === "Escape") {
              setDraft(null)
              event.currentTarget.blur()
            }
          }}
        />
        <span className="unit">bpm</span>
      </div>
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
      <MixEditorButton
        title="Metronome Settings"
        aria-label="Metronome Settings"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        icon={<IconChevronDown size={20} />}
      />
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
    <header className="mix-editor-header">
      <div className="mix-editor-header-content">
        <div className="mix-editor-menu">
          <button type="button" className="mix-editor-menu-opener" aria-label="Studio menu" title="Studio menu">
            <IconMenu size={24} />
          </button>
          <Link href="/" aria-label="Back to Bunnify home" className="flex items-center">
            <BunnifyWordmark size="sm" />
          </Link>
          <button type="button" className="studio-header-membership-button" aria-label="Get Membership">
            Get
            <IconCrown size={16} />
          </button>
        </div>

        <ProjectName />

        <div className="mix-editor-toolbar-sidetabs">
          <button
            type="button"
            className="mix-editor-header-collaboration-status"
            title="Version History"
            aria-label="Version History"
            onClick={() => actions.setSideTab("history")}
          >
            {ui.saving ? (
              <span className="studio-spinner" role="status" aria-label="Saving" />
            ) : (
              <span aria-live="polite">
                <span className="ds-glyphs-secondary">Last Saved</span>
                <br />
                <span>{savedLabel}</span>
              </span>
            )}
          </button>
          <DsButton
            title="Save (⌘ + S)"
            color="secondary"
            size="medium"
            icon={<IconCloudUpload size={16} />}
            disabled={!dirty || ui.saving}
            onClick={() => actions.save()}
          >
            Save
          </DsButton>
          <div className="mix-editor-header-publish-button-container">
            <DsButton
              title="Publish"
              color="primary"
              size="medium"
              icon={<IconGlobe size={16} />}
              disabled={ui.recording || ui.saving}
              onClick={() => updateUi({ publishOpen: true })}
            >
              Publish
            </DsButton>
          </div>
        </div>
      </div>

      <div className="mix-editor-toolbar">
        <div className="mix-editor-toolbar-left">
          <div className="mix-editor-button-group" style={{ marginRight: "auto" }}>
            <MixEditorButton
              title="Undo (⌘ + Z)"
              aria-label="Undo"
              icon={<IconUndo size={20} />}
              disabled={state.past.length === 0}
              onClick={actions.undo}
            />
            <MixEditorButton
              title="Redo (⌘ + Shift + Z)"
              aria-label="Redo"
              icon={<IconRedo size={20} />}
              disabled={state.future.length === 0}
              onClick={actions.redo}
            />
          </div>

          <DsIconButton
            color="tertiary"
            size="medium"
            shape="circle"
            className="studio-musical-typing-button"
            label="Toggle Musical Typing"
            title="Toggle Musical Typing (⌘ + K)"
            aria-pressed={ui.musicalTyping}
            onClick={() => updateUi({ musicalTyping: !ui.musicalTyping })}
            icon={<IconMusicalTyping size={16} />}
          />

          <div className="mix-editor-toolbar-met-bpm-tsig-keysig">
            <div className="mix-editor-button-group">
              <MixEditorButton
                toggle
                enabled={doc.metronome}
                className="studio-toolbar-metronome-button"
                title="Enable Metronome (M)"
                aria-label="Enable Metronome"
                aria-pressed={doc.metronome}
                onClick={() => dispatch({ type: "TOGGLE_METRONOME" })}
                icon={<IconMetronome size={20} />}
              />
              <MetronomeMenu />
              <BpmField />
              <div className="mix-editor-button mix-editor-toolbar-metronome-value" title="Time signature">
                <div>
                  <span>4</span>
                </div>
                <span className="separator">/</span>
                <div>
                  <span>4</span>
                </div>
              </div>
            </div>
            <div>
              <MixEditorButton
                className="mix-editor-toolbar-key"
                title="Key signature"
                aria-label="Key signature"
                onClick={() => dispatch({ type: "SET_KEY", root: doc.keyRoot + 1 })}
              >
                {keyLabel(doc.keyRoot, doc.scale)}
              </MixEditorButton>
            </div>
          </div>
        </div>

        <div className="mix-editor-toolbar-center">
          <div className="mix-editor-button-group">
            <MixEditorButton
              className="mix-editor-toolbar-playback-nav-button"
              title={ui.playing ? "Pause (Space)" : "Play (Space)"}
              aria-label={ui.playing ? "Pause" : "Play"}
              onClick={actions.togglePlay}
              icon={ui.playing ? <PauseIcon /> : <IconPlay size={20} />}
            />
            <MixEditorButton
              title="Set Playhead to Beginning of Project (Enter or Return)"
              aria-label="Set playhead to beginning of project"
              onClick={() => (ui.playing ? actions.stop() : actions.jumpToStart())}
              icon={<IconSkipBack size={20} />}
            />
            <RecordButton
              title="Start Recording (R)"
              aria-label="Start Recording"
              recording={ui.recording}
              onClick={actions.toggleRecord}
            />
            <MixEditorButton
              toggle
              aria-pressed={doc.cycle}
              title="Cycle (C)"
              aria-label="Toggle Cycle"
              onClick={() => dispatch({ type: "TOGGLE_CYCLE" })}
              icon={<IconRepeat size={20} />}
            />
            <button
              type="button"
              className="mix-editor-button mix-editor-toolbar-time-display-button"
              title="Change Display Mode"
              onClick={() => updateUi({ timeMode: ui.timeMode === "time" ? "beats" : "time" })}
            >
              <span
                ref={timeDisplayElRef}
                className={cn("mix-editor-toolbar-time-display", ui.recording && "recording")}
                suppressHydrationWarning
              >
                {timeText}
              </span>
            </button>
          </div>
        </div>

        <div className="mix-editor-toolbar-right">
          <MixEditorButton
            className="mix-editor-toolbar-mastering-button"
            aria-label="Mastering"
            aria-pressed={ui.sideTab === "mastering"}
            onClick={() => actions.setSideTab("mastering")}
            icon={
              <IconMastering size={24} className="mix-editor-toolbar-mastering-button-icon" />
            }
          >
            <div className="mix-editor-toolbar-mastering-button-titles">
              <span className="typography-footnote-medium">Mastering</span>
              <span className="typography-footnote-regular mix-editor-toolbar-mastering-button-subtitle ds-glyphs-secondary">
                Select Preset
                <IconChevronRight size={14} className="mastering-chevron" />
              </span>
            </div>
            <IconChevronRight
              size={14}
              className="mix-editor-toolbar-mastering-compact-button-chevron mastering-chevron"
            />
          </MixEditorButton>

          <MasterVolume />

          <DsIconButton
            color="tertiary"
            size="medium"
            shape="circle"
            className="studio-screen-record-button"
            label="Record Video"
            title="Record Video"
            aria-pressed={ui.screenRecording}
            onClick={() => updateUi({ screenRecording: !ui.screenRecording })}
            icon={<IconScreenRecord size={24} />}
          />
          <DsIconButton
            color="tertiary"
            size="medium"
            shape="circle"
            label="Invite"
            title="Invite"
            icon={<IconUsersAdd size={16} />}
          />
          <DsIconButton
            color="tertiary"
            size="medium"
            shape="circle"
            label="Notifications"
            title="Notifications"
            icon={<IconBell size={12} />}
          />
        </div>
      </div>
    </header>
  )
}
