"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { timeAgo } from "@/lib/format"
import { cn } from "@/lib/utils"
import {
  MASTERING_PRESETS,
  bandlabSounds,
  instrumentLabel,
  prettySoundName,
  type BandlabPack,
  type BandlabSample,
} from "@/lib/bandlab-official"
import { IconBandlabSounds, IconPlus, IconSliders, IconX } from "./icons"
import { DsButton, DsIconButton, SegmentedControl } from "./official"
import { LottiePlayer } from "./lottie-player"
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

function SearchField({
  placeholder,
  value,
  onChange,
}: {
  placeholder: string
  value: string
  onChange: (value: string) => void
}) {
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
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-8 w-full rounded-lg bg-elev pl-9 pr-3 text-[14px] text-fg outline-none placeholder:text-fg-3 focus-visible:ring-1 focus-visible:ring-ring"
      />
    </div>
  )
}

function SegmentedRow<T extends string>({
  label,
  items,
  value,
  onChange,
}: {
  label: string
  items: readonly { id: T; label: string }[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <SegmentedControl
      ariaLabel={label}
      options={items.map((item) => ({ id: item.id, label: item.label }))}
      value={value}
      onChange={(id) => onChange(id as T)}
      className="segmented-control-with-equal-item-width w-full"
    />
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

function PlayGlyph({ playing, size = 16 }: { playing: boolean; size?: number }) {
  return playing ? (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true">
      <rect x="3" y="2" width="3.5" height="12" rx="1" fill="currentColor" />
      <rect x="9.5" y="2" width="3.5" height="12" rx="1" fill="currentColor" />
    </svg>
  ) : (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true">
      <path
        d="M4.6 2.5a.8.8 0 0 1 1.2-.68l8.1 5.5a.8.8 0 0 1 0 1.36l-8.1 5.5a.8.8 0 0 1-1.2-.68V2.5Z"
        fill="currentColor"
      />
    </svg>
  )
}

function formatKey(key: string): string {
  return key.replace(/\b([a-z])/g, (letter) => letter.toUpperCase())
}

function sampleMeta(sample: BandlabSample, oneShot: boolean): string {
  if (!oneShot) {
    const parts: string[] = []
    if (sample.bpm) parts.push(`${sample.bpm} BPM`)
    if (sample.key) parts.push(formatKey(sample.key))
    if (parts.length === 0) parts.push(instrumentLabel(sample.instrument))
    return parts.join(" · ")
  }
  const minutes = Math.floor(sample.duration / 60)
  const seconds = Math.round(sample.duration % 60)
  const length =
    minutes > 0 ? `${minutes}:${String(seconds).padStart(2, "0")}` : `${Math.max(1, Math.round(sample.duration))}s`
  return [instrumentLabel(sample.instrument), length].filter(Boolean).join(" · ")
}

function SampleTile({
  sample,
  oneShot,
  playing,
  adding,
  onToggle,
  onAdd,
}: {
  sample: BandlabSample
  oneShot: boolean
  playing: boolean
  adding: boolean
  onToggle: () => void
  onAdd: () => void
}) {
  const name = prettySoundName(sample.name)
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="relative aspect-square overflow-hidden rounded-lg bg-elev">
        {sample.imageUrl ? (
          // Cover art is served from BandLab's public CDN.
          <img src={sample.imageUrl} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
        ) : null}
        <button
          type="button"
          aria-label={playing ? `Pause ${name}` : `Play ${name}`}
          aria-pressed={playing}
          onClick={onToggle}
          className="absolute inset-0 flex items-center justify-center bg-ink/0 text-fg transition-colors hover:bg-ink/25 focus-visible:bg-ink/25 focus-visible:outline-none"
        >
          <span
            className={cn(
              "flex size-10 items-center justify-center rounded-full bg-ink/60 backdrop-blur-sm transition-colors",
              playing && "bg-blue",
            )}
          >
            <PlayGlyph playing={playing} />
          </span>
        </button>
        <button
          type="button"
          aria-label={`Add ${name} to project at the playhead`}
          title="Add to project at the playhead"
          disabled={adding}
          onClick={onAdd}
          className="absolute right-1.5 top-1.5 flex size-8 items-center justify-center rounded-full bg-ink/60 text-fg backdrop-blur-sm transition-colors hover:bg-ink/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default"
        >
          {adding ? <span className="studio-spinner" role="status" aria-label="Adding sound" /> : <IconPlus size={16} />}
        </button>
      </div>
      <span className="truncate text-[13px] font-medium leading-4 text-fg" title={name}>
        {name}
      </span>
      <span className="truncate text-[12px] leading-4 text-fg-2">{sampleMeta(sample, oneShot)}</span>
    </div>
  )
}

function PackTile({
  pack,
  playing,
  onToggle,
}: {
  pack: BandlabPack
  playing: boolean
  onToggle: () => void
}) {
  const creator = pack.creator ? pack.creator.replace(/\s*\(bandlab\)$/i, "") : null
  const byline = [creator, pack.samplesCount ? `${pack.samplesCount} samples` : null].filter(Boolean).join(" · ")
  return (
    <div className="flex items-center gap-3 rounded-lg border border-line p-2">
      <div className="relative size-16 shrink-0 overflow-hidden rounded-md bg-elev">
        {pack.imageUrl ? (
          <img src={pack.imageUrl} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
        ) : null}
        <button
          type="button"
          aria-label={playing ? `Pause ${pack.name} preview` : `Play ${pack.name} preview`}
          aria-pressed={playing}
          onClick={onToggle}
          className="absolute inset-0 flex items-center justify-center bg-ink/40 text-fg transition-colors hover:bg-ink/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          <PlayGlyph playing={playing} size={14} />
        </button>
      </div>
      <div className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-medium leading-4 text-fg" title={pack.name}>
          {pack.name}
        </span>
        <span className="block truncate text-[12px] leading-4 text-fg-2">{byline}</span>
        {pack.description ? (
          <span className="mt-0.5 line-clamp-2 block text-[12px] leading-4 text-fg-3">{pack.description}</span>
        ) : null}
      </div>
    </div>
  )
}

type SoundSection = "loops" | "oneShots" | "packs"

const SOUND_SECTIONS: readonly { id: SoundSection; label: string }[] = [
  { id: "loops", label: "Loops" },
  { id: "oneShots", label: "One Shots" },
  { id: "packs", label: "Packs" },
]

function matchesQuery(query: string, values: (string | null | undefined)[]): boolean {
  if (!query) return true
  return values.filter(Boolean).join(" ").toLowerCase().includes(query)
}

function BandlabSoundsBrowser() {
  const { doc, actions, showNotice } = useStudio()
  const [section, setSection] = useState<SoundSection>("loops")
  const [query, setQuery] = useState("")
  const [playingId, setPlayingId] = useState<string | null>(null)
  const [addingId, setAddingId] = useState<string | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    return () => {
      const audio = audioRef.current
      if (!audio) return
      audio.pause()
      audio.src = ""
      audioRef.current = null
    }
  }, [])

  const stopPreview = useCallback(() => {
    audioRef.current?.pause()
    setPlayingId(null)
  }, [])

  const togglePreview = useCallback(
    (id: string, url: string) => {
      if (!url) return
      let audio = audioRef.current
      if (!audio) {
        audio = new Audio()
        audio.preload = "auto"
        audio.addEventListener("ended", () => setPlayingId(null))
        audioRef.current = audio
      }
      if (playingId === id) {
        audio.pause()
        setPlayingId(null)
        return
      }
      audio.src = url
      setPlayingId(id)
      void audio.play().catch(() => {
        setPlayingId(null)
        showNotice("Could not play that preview.")
      })
    },
    [playingId, showNotice],
  )

  const addToProject = useCallback(
    async (sample: BandlabSample) => {
      if (addingId) return
      const name = prettySoundName(sample.name)
      setAddingId(sample.id)
      try {
        const response = await fetch(`/api/bandlab-sounds?url=${encodeURIComponent(sample.wavUrl)}`)
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        const blob = await response.blob()
        const file = new File([blob], `${name}.wav`, { type: blob.type || "audio/wav" })
        await actions.importFiles([file], doc.playhead)
        showNotice(`Added "${name}" at the playhead.`)
      } catch (error) {
        console.log("[v0] Could not add BandLab sound:", error)
        showNotice("Could not add that sound. Try again.")
      } finally {
        setAddingId(null)
      }
    },
    [actions, addingId, doc.playhead, showNotice],
  )

  const normalizedQuery = query.trim().toLowerCase()
  const samples = section === "loops" ? bandlabSounds.loops : section === "oneShots" ? bandlabSounds.oneShots : []
  const visibleSamples = samples.filter((sample) =>
    matchesQuery(normalizedQuery, [
      prettySoundName(sample.name),
      sample.instrument,
      sample.key,
      ...sample.genres,
      ...sample.characters,
    ]),
  )
  const visiblePacks = bandlabSounds.packs.filter((pack) =>
    matchesQuery(normalizedQuery, [pack.name, pack.creator, pack.description, ...pack.genres]),
  )
  const resultCount = section === "packs" ? visiblePacks.length : visibleSamples.length

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex items-center">
        <IconBandlabSounds size={18} className="h-[18px] w-[117px] text-fg" />
      </div>
      <SearchField placeholder="Search sounds" value={query} onChange={setQuery} />
      <SegmentedRow
        label="Sound type"
        items={SOUND_SECTIONS}
        value={section}
        onChange={(next) => {
          stopPreview()
          setSection(next)
        }}
      />
      <span className="sr-only" aria-live="polite">
        {resultCount} {section === "packs" ? "packs" : section === "loops" ? "loops" : "one shots"}
      </span>
      <div className="min-h-0 flex-1 overflow-y-auto pb-2">
        {section === "packs" ? (
          <div className="flex flex-col gap-2.5">
            {visiblePacks.map((pack) => (
              <PackTile
                key={pack.id}
                pack={pack}
                playing={playingId === pack.id}
                onToggle={() => togglePreview(pack.id, pack.audioUrl)}
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-3 gap-y-4">
            {visibleSamples.map((sample) => (
              <SampleTile
                key={sample.id}
                sample={sample}
                oneShot={section === "oneShots"}
                playing={playingId === sample.id}
                adding={addingId === sample.id}
                onToggle={() => togglePreview(sample.id, sample.audioUrl)}
                onAdd={() => void addToProject(sample)}
              />
            ))}
          </div>
        )}
        {resultCount === 0 ? (
          <div className="flex flex-col items-center gap-1 py-10 text-center">
            <span className="text-[14px] font-medium text-fg">No sounds found</span>
            <span className="text-[13px] text-fg-2">Try a different name, instrument or genre.</span>
          </div>
        ) : null}
      </div>
    </div>
  )
}

const BEAT_SECTIONS: readonly { id: string; label: string }[] = [
  { id: "featured", label: "Featured" },
  { id: "top10", label: "Top 10" },
  { id: "genres", label: "Genres" },
  { id: "free", label: "Free" },
]

function BeatsTab() {
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState("featured")
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pb-2">
      <div className="flex items-center">
        <span className="text-[18px] font-semibold leading-6 text-fg">Beats</span>
      </div>
      <SearchField placeholder="Search beats" value={query} onChange={setQuery} />
      <SegmentedRow label="Beat categories" items={BEAT_SECTIONS} value={filter} onChange={setFilter} />
      <TileSkeletons />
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

function HistoryTab() {
  const { revisions, actions } = useStudio()
  const [restoringId, setRestoringId] = useState<string | null>(null)

  const restore = async (id: string) => {
    if (restoringId) return
    setRestoringId(id)
    await actions.restoreRevision(id)
    setRestoringId(null)
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto pb-2">
      <div className="rounded-lg border border-line-2 bg-elev-2 px-3 py-2.5">
        <span className="block text-[13px] font-medium leading-5 text-fg">Current Version</span>
        <span className="block text-[12px] leading-4 text-fg-2">Working copy</span>
      </div>
      {revisions.length === 0 ? (
        <p className="rounded-lg border border-dashed border-line px-3 py-3 text-[12px] leading-5 text-fg-2">
          No saved versions yet. Use Save to keep a snapshot here. Earlier versions are never overwritten.
        </p>
      ) : (
        revisions.map((revision) => (
          <div
            key={revision.id}
            className="flex items-start justify-between gap-3 rounded-lg border border-line px-3 py-2.5"
          >
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="truncate text-[13px] font-medium leading-5 text-fg">{revision.name}</span>
              <span className="text-[12px] leading-4 text-fg-2">
                {revision.kind === "publish" ? "Published" : "Saved"} · {timeAgo(revision.createdAt)}
              </span>
              <span className="text-[11px] leading-4 text-fg-3">
                {revision.trackCount} {revision.trackCount === 1 ? "track" : "tracks"} · {revision.regionCount}{" "}
                {revision.regionCount === 1 ? "clip" : "clips"}
              </span>
            </div>
            <button
              type="button"
              disabled={restoringId !== null}
              onClick={() => void restore(revision.id)}
              className="shrink-0 rounded-full bg-elev-2 px-2.5 py-1 text-[11px] font-semibold text-fg hover:bg-elev-3 disabled:opacity-50"
            >
              {restoringId === revision.id ? "Restoring..." : "Restore"}
            </button>
          </div>
        ))
      )}
    </div>
  )
}

function MasteringTab() {
  const [presetId, setPresetId] = useState<string>(MASTERING_PRESETS[0].id)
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
        <DsIconButton
          color="tertiary"
          size="compact"
          shape="circle"
          label="Add a reference track"
          title="Add a reference track"
          icon={<IconPlus size={16} />}
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        {MASTERING_PRESETS.map((preset) => {
          const active = preset.id === presetId
          return (
            <button
              key={preset.id}
              type="button"
              aria-pressed={active}
              onClick={() => setPresetId(preset.id)}
              className={cn(
                "flex h-14 items-center gap-2 rounded-lg border px-2 text-left transition-colors",
                active ? "border-fg bg-elev-2" : "border-line hover:bg-elev",
              )}
            >
              <LottiePlayer src={preset.animation} className="size-11 shrink-0" />
              <span className="truncate text-[13px] font-medium leading-4 text-fg">{preset.name}</span>
            </button>
          )
        })}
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

      <DsButton color="primary" size="medium" fullWidth className="mt-auto shrink-0">
        Apply
      </DsButton>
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
      className="fixed inset-0 z-[55] flex w-full max-w-full flex-col border-l border-line bg-panel px-4 pb-3 pt-3 shadow-[-16px_0_32px_rgba(0,0,0,0.45)] sm:absolute sm:inset-y-0 sm:left-auto sm:right-0 sm:w-[400px]"
    >
      <div className="mb-3 flex h-8 shrink-0 items-center justify-between gap-2">
        <h2 className="truncate text-[16px] font-semibold leading-6 text-fg">{TITLES[tab]}</h2>
        <div className="flex items-center gap-1">
          {tab === "mastering" ? (
            <DsIconButton
              color="tertiary"
              size="compact"
              shape="circle"
              label="Input Gain"
              title="Input Gain"
              icon={<IconSliders size={16} />}
            />
          ) : null}
          <DsIconButton
            color="tertiary"
            size="compact"
            shape="circle"
            label="Close"
            onClick={actions.closeSideTab}
            icon={<IconX size={16} />}
          />
        </div>
      </div>

      {tab === "lyrics" ? <LyricsTab /> : null}
      {tab === "loops" ? <BandlabSoundsBrowser /> : null}
      {tab === "beats" ? <BeatsTab /> : null}
      {tab === "history" ? <HistoryTab /> : null}
      {tab === "mastering" ? <MasteringTab /> : null}
    </aside>
  )
}
