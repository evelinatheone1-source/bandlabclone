"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"
import { IconBandlabSounds, IconPlus, IconSliders, IconX } from "./icons"
import { useStudio } from "./studio-context"
import type { SideTab } from "./studio-context"

function SearchIcon({ size = 16, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="2" />
      <path d="m15.5 15.5 5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

const TITLES: Record<SideTab, string> = {
  lyrics: "Lyrics/Notes",
  loops: "BandLab Sounds",
  beats: "Beats",
  history: "Version History",
  mastering: "Mastering",
}

function SearchField({ placeholder }: { placeholder: string }) {
  return (
    <div className="relative">
      <SearchIcon
        size={16}
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-3"
      />
      <input
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        className="h-8 w-full rounded-lg bg-elev pl-9 pr-3 text-[14px] text-fg outline-none placeholder:text-fg-3 focus-visible:ring-1 focus-visible:ring-ring"
      />
    </div>
  )
}

function SegmentedRow({ items, active }: { items: string[]; active: string }) {
  return (
    <div className="flex h-8 items-center gap-0.5 rounded-full bg-elev p-0.5">
      {items.map((item) => (
        <span
          key={item}
          className={cn(
            "flex h-7 flex-1 items-center justify-center rounded-full px-2 text-[13px] font-medium",
            item === active ? "bg-elev-2 text-fg" : "text-fg-2",
          )}
        >
          {item}
        </span>
      ))}
    </div>
  )
}

function TileSkeletons() {
  return (
    <div className="grid grid-cols-2 gap-3" aria-hidden="true">
      {Array.from({ length: 8 }, (_, index) => (
        <div key={index} className="flex flex-col gap-2">
          <div className="aspect-square w-full animate-pulse rounded-lg bg-elev" />
          <div className="h-3 w-3/4 animate-pulse rounded bg-elev" />
          <div className="h-2.5 w-1/2 animate-pulse rounded bg-elev" />
        </div>
      ))}
    </div>
  )
}

function LyricsTab() {
  const [notes, setNotes] = useState("")
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <textarea
        aria-label="Lyrics and notes"
        placeholder="Write lyrics or notes for this project…"
        value={notes}
        onChange={(event) => setNotes(event.target.value)}
        className="min-h-0 flex-1 resize-none rounded-lg bg-elev p-3 text-[14px] leading-6 text-fg outline-none placeholder:text-fg-3 focus-visible:ring-1 focus-visible:ring-ring"
      />
    </div>
  )
}

function SoundsTab({ kind }: { kind: "loops" | "beats" }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pb-2">
      <div className="flex items-center">
        {kind === "loops" ? (
          <IconBandlabSounds size={18} className="h-[18px] w-[117px] text-fg" />
        ) : (
          <span className="text-[18px] font-semibold leading-6 text-fg">Beats</span>
        )}
      </div>
      <SearchField placeholder={kind === "loops" ? "Search sounds" : "Search beats"} />
      <SegmentedRow
        items={kind === "loops" ? ["All", "Loops", "One Shots", "Samples"] : ["Featured", "Top 10", "Genres", "Free"]}
        active={kind === "loops" ? "All" : "Featured"}
      />
      <TileSkeletons />
    </div>
  )
}

function HistoryTab() {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto pb-2">
      <div className="rounded-lg border border-line-2 bg-elev-2 px-3 py-2.5">
        <span className="block text-[13px] font-medium leading-5 text-fg">Current Version</span>
        <span className="block text-[12px] leading-4 text-fg-2">Today</span>
      </div>
      {Array.from({ length: 3 }, (_, index) => (
        <div
          key={index}
          aria-hidden="true"
          className="flex flex-col gap-2 rounded-lg border border-dashed border-line px-3 py-2.5"
        >
          <span className="h-3 w-2/3 animate-pulse rounded bg-elev" />
          <span className="h-2.5 w-1/3 animate-pulse rounded bg-elev" />
        </div>
      ))}
    </div>
  )
}

const MASTERING_PRESETS = [
  "#b400ff",
  "#f12c18",
  "#2f93f6",
  "#ff690d",
  "#00c37d",
  "#29dbe5",
  "#ffc400",
  "#ff4fa3",
]

function MasteringTab() {
  const [preset, setPreset] = useState(0)
  const [intensity, setIntensity] = useState(50)

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pb-2">
      <div className="flex items-center gap-3 rounded-lg border border-line px-3 py-2.5">
        <div className="min-w-0 flex-1">
          <span className="block text-[14px] font-medium leading-5 text-fg">Reference Track</span>
          <span className="block text-[12px] leading-4 text-fg-2">
            Import a reference track to match its sonic profile
          </span>
        </div>
        <button
          type="button"
          aria-label="Add a reference track"
          title="Add a reference track"
          className="flex size-8 shrink-0 items-center justify-center rounded-full bg-elev-2 text-fg transition-colors hover:bg-elev-3"
        >
          <IconPlus size={16} />
        </button>
      </div>

      <div className="grid grid-cols-4 gap-2.5">
        {MASTERING_PRESETS.map((color, index) => (
          <button
            key={color}
            type="button"
            aria-label={`Mastering preset ${index + 1}`}
            aria-pressed={preset === index}
            onClick={() => setPreset(index)}
            className={cn(
              "flex h-14 items-center justify-center rounded-lg border transition-colors",
              preset === index ? "border-fg bg-elev-2" : "border-line hover:bg-elev",
            )}
          >
            <span
              aria-hidden="true"
              className="size-8 rounded-full"
              style={{ background: color }}
            />
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-2 rounded-lg border border-line px-3 py-3">
        <span className="text-[13px] font-medium text-fg">Intensity</span>
        <input
          type="range"
          min={0}
          max={100}
          value={intensity}
          aria-label="Mastering intensity"
          onChange={(event) => setIntensity(Number(event.target.value))}
          className="accent-accent"
        />
      </div>

      <button
        type="button"
        className="mt-auto flex h-10 shrink-0 items-center justify-center rounded-full bg-fg px-3 text-[16px] font-medium text-ink transition-colors hover:bg-fg-2"
      >
        Apply
      </button>
    </div>
  )
}

export function SidePanel() {
  const { ui, actions } = useStudio()
  const tab = ui.sideTab
  if (!tab) return null

  return (
    <aside
      aria-label={TITLES[tab]}
      className="absolute inset-y-0 right-0 z-[55] flex w-[400px] flex-col border-l border-line bg-panel px-4 pb-3 pt-3 shadow-[-16px_0_32px_rgba(0,0,0,0.45)]"
    >
      <div className="mb-3 flex h-8 shrink-0 items-center justify-between gap-2">
        <h2 className="truncate text-[16px] font-semibold leading-6 text-fg">{TITLES[tab]}</h2>
        <div className="flex items-center gap-1">
          {tab === "mastering" ? (
            <button
              type="button"
              aria-label="Input Gain"
              title="Input Gain"
              className="flex size-7 items-center justify-center rounded-full text-fg-2 transition-colors hover:bg-elev-2 hover:text-fg"
            >
              <IconSliders size={16} />
            </button>
          ) : null}
          <button
            type="button"
            aria-label="Close"
            onClick={actions.closeSideTab}
            className="flex size-7 items-center justify-center rounded-full text-fg-2 transition-colors hover:bg-elev-2 hover:text-fg"
          >
            <IconX size={16} />
          </button>
        </div>
      </div>

      {tab === "lyrics" ? <LyricsTab /> : null}
      {tab === "loops" ? <SoundsTab kind="loops" /> : null}
      {tab === "beats" ? <SoundsTab kind="beats" /> : null}
      {tab === "history" ? <HistoryTab /> : null}
      {tab === "mastering" ? <MasteringTab /> : null}
    </aside>
  )
}
