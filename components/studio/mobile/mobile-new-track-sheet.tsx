"use client"

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react"
import { BunnifyWordmark } from "@/components/brand/bunnify-wordmark"
import { cn } from "@/lib/utils"
import { IconCrown } from "../icons"
import { DsButton } from "../official"
import {
  SheetIconBeats,
  SheetIconDrumMachine,
  SheetIconGuitar,
  SheetIconImport,
  SheetIconKeys,
  SheetIconLooper,
  SheetIconMic,
  SheetIconPalette,
  SheetIconSampler,
  SheetIconSongStarter,
  SheetIconSounds,
} from "./mobile-track-icons"

const EXIT_MS = 360

type SheetChoice = {
  title: string
  description: string
  icon: ReactNode
  tone: string
  cut?: string
  soon: boolean
  action?: "voice" | "loops" | "beats"
}

const TRACK_CHOICES: SheetChoice[] = [
  { title: "Voice/Audio", description: "Record with AutoPitch + FX", icon: <SheetIconMic size={23} />, tone: "bg-brand", soon: false, action: "voice" },
  { title: "Guitar", description: "Jam with Amps + FX", icon: <SheetIconGuitar size={27} />, tone: "bg-cyan", cut: "#18b7c8", soon: true },
  { title: "Bass", description: "Find your signature tone", icon: <SheetIconGuitar size={27} />, tone: "bg-blue", cut: "#2f8ff2", soon: true },
  { title: "Looper", description: "Easily make complete tracks", icon: <SheetIconLooper size={24} />, tone: "bg-amber", soon: true },
  { title: "Virtual Instruments", description: "Record kits, keys and more", icon: <SheetIconKeys size={24} />, tone: "bg-green", soon: true },
  { title: "Sampler", description: "Turn any sound into an instrument", icon: <SheetIconSampler size={24} />, tone: "bg-accent", soon: true },
  { title: "Drum Machine", description: "Make beats in seconds", icon: <SheetIconDrumMachine size={23} />, tone: "bg-orange", soon: true },
]

const DISCOVER_CHOICES: SheetChoice[] = [
  { title: "Palette", description: "Find matching loops", icon: <SheetIconPalette size={24} />, tone: "bg-[#e94bb5]", soon: true },
  { title: "SongStarter", description: "Generate musical ideas", icon: <SheetIconSongStarter size={23} />, tone: "bg-blue", soon: true },
]

export interface NewTrackSheetProps {
  onClose: () => void
  onRecordVoice: () => void
  onOpenLibrary: (tab: "loops" | "beats") => void
  onImport: (files: File[]) => void
}

/**
 * First-run "New Track" sheet. It slides up over the studio on entry and slides back down when
 * dismissed. Only Voice/Audio, Import, Sounds and Beats are wired; everything else is marked Soon.
 */
export function MobileNewTrackSheet({ onClose, onRecordVoice, onOpenLibrary, onImport }: NewTrackSheetProps) {
  const [shown, setShown] = useState(false)
  const closingRef = useRef(false)
  const timerRef = useRef(0)

  useEffect(() => {
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)))
    return () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(timerRef.current)
    }
  }, [])

  const dismiss = useCallback(
    (after?: () => void) => {
      if (closingRef.current) return
      closingRef.current = true
      setShown(false)
      timerRef.current = window.setTimeout(() => {
        after?.()
        onClose()
      }, EXIT_MS)
    },
    [onClose],
  )

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") dismiss()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [dismiss])

  const choose = (choice: SheetChoice) => {
    if (choice.soon) return
    if (choice.action === "voice") dismiss(onRecordVoice)
    else if (choice.action === "loops" || choice.action === "beats") dismiss(() => onOpenLibrary(choice.action as "loops" | "beats"))
  }

  return (
    <div
      className={cn(
        "fixed inset-0 z-[120] flex flex-col bg-ink transition-opacity duration-300 ease-out",
        shown ? "opacity-100" : "opacity-0",
      )}
      role="presentation"
    >
      <div
        className="flex shrink-0 items-center justify-center"
        style={{ height: "calc(58px + env(safe-area-inset-top))", paddingTop: "env(safe-area-inset-top)" }}
      >
        <BunnifyWordmark size="lg" className="pointer-events-none" />
      </div>

      <div className="relative min-h-0 flex-1" onClick={() => dismiss()}>
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby="mobile-new-track-title"
          onClick={(event) => event.stopPropagation()}
          className={cn(
            "absolute inset-0 flex flex-col rounded-t-[26px] bg-panel px-5 pt-2.5 shadow-[0_-18px_50px_rgba(0,0,0,0.5)] transition-transform duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform",
            shown ? "translate-y-0" : "translate-y-full",
          )}
          style={{ paddingBottom: "max(env(safe-area-inset-bottom), 14px)" }}
        >
          <div aria-hidden="true" className="mx-auto mb-3 h-1 w-12 shrink-0 rounded-full bg-[#3d434b]" />
          <div className="mb-2 flex shrink-0 items-center justify-between gap-4">
            <h2 id="mobile-new-track-title" className="text-[26px] leading-tight font-semibold tracking-[-0.02em] text-fg">
              New Track
            </h2>
            <DsButton
              color="monetization"
              size="medium"
              aria-label="Get Bunnify Membership"
              onClick={() => dismiss()}
              iconAfter={<IconCrown size={16} />}
            >
              Get
            </DsButton>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <div className="flex flex-col pb-1">
              {TRACK_CHOICES.map((choice) => (
                <SheetRow key={choice.title} choice={choice} onChoose={choose} />
              ))}
            </div>

            <h3 className="mt-2 mb-1 text-[19px] leading-6 font-semibold tracking-[-0.01em] text-fg">Discover</h3>
            <div className="flex flex-col pb-2">
              {DISCOVER_CHOICES.map((choice) => (
                <SheetRow key={choice.title} choice={choice} onChoose={choose} />
              ))}
            </div>
          </div>

          <div className="grid shrink-0 grid-cols-3 gap-2.5 pt-3">
            {/* A real file input laid over the tile: iOS Safari only opens the picker from a direct tap. */}
            <label className="relative flex min-h-[78px] cursor-pointer flex-col items-center justify-center gap-1.5 overflow-hidden rounded-2xl bg-panel-2 text-fg active:bg-elev-3">
              <SheetIconImport size={25} />
              <span className="text-[14px] leading-4 font-semibold">Import</span>
              <input
                type="file"
                accept="audio/*,.mp3,.m4a,.mp4,.wav,.aac,.ogg,.oga,.opus,.flac,.aif,.aiff,.caf,.webm"
                multiple
                aria-label="Import audio files"
                onChange={(event) => {
                  const files = Array.from(event.target.files ?? [])
                  event.target.value = ""
                  if (files.length) dismiss(() => onImport(files))
                }}
                className="absolute inset-0 size-full cursor-pointer opacity-0"
              />
            </label>
            <button
              type="button"
              onClick={() => dismiss(() => onOpenLibrary("loops"))}
              className="flex min-h-[78px] flex-col items-center justify-center gap-1.5 rounded-2xl bg-panel-2 text-fg active:bg-elev-3"
            >
              <SheetIconSounds size={25} />
              <span className="text-[14px] leading-4 font-semibold">Sounds</span>
            </button>
            <button
              type="button"
              onClick={() => dismiss(() => onOpenLibrary("beats"))}
              className="flex min-h-[78px] flex-col items-center justify-center gap-1.5 rounded-2xl bg-panel-2 text-fg active:bg-elev-3"
            >
              <SheetIconBeats size={25} />
              <span className="text-[14px] leading-4 font-semibold">Beats</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  )
}

function SheetRow({ choice, onChoose }: { choice: SheetChoice; onChoose: (choice: SheetChoice) => void }) {
  return (
    <button
      type="button"
      disabled={choice.soon}
      aria-label={choice.soon ? `${choice.title} - coming soon` : choice.title}
      onClick={() => onChoose(choice)}
      className={cn(
        "flex min-h-[58px] w-full items-center gap-3.5 rounded-xl py-1.5 text-left",
        choice.soon ? "cursor-default" : "active:bg-elev",
      )}
    >
      <span
        className={cn("flex size-10 shrink-0 items-center justify-center rounded-full text-onnight", choice.tone)}
        style={choice.cut ? ({ "--icon-cut": choice.cut } as CSSProperties) : undefined}
      >
        {choice.icon}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-[16px] leading-5 font-semibold tracking-[-0.01em] text-fg">{choice.title}</span>
        <span className="truncate text-[14px] leading-5 text-fg-2">{choice.description}</span>
      </span>
      {choice.soon ? (
        <span className="ml-auto shrink-0 rounded-full bg-panel-2 px-2.5 py-1 text-[11px] leading-3 font-semibold tracking-[0.02em] text-fg-2 uppercase">
          Soon
        </span>
      ) : null}
    </button>
  )
}
