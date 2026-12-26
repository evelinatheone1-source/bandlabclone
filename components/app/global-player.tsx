"use client"

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react"
import { cn } from "@/lib/utils"
import { formatDuration } from "@/lib/format"
import {
  IconNote,
  IconPause,
  IconPlay,
  IconQueue,
  IconSkipBack,
  IconSkipForward,
  IconVolume,
  IconVolumeX,
  IconX,
} from "./icons"
import { usePlayer } from "./player-context"
import { Equalizer } from "./ui"

function clampRatio(clientX: number, element: HTMLElement): number {
  const rect = element.getBoundingClientRect()
  if (!rect.width) return 0
  return Math.min(1, Math.max(0, (clientX - rect.left) / rect.width))
}

function ProgressBar() {
  const { track, position, duration, seek } = usePlayer()
  const barRef = useRef<HTMLDivElement>(null)
  const draggingRef = useRef(false)
  const [dragValue, setDragValue] = useState<number | null>(null)

  const total = duration || track?.durationSeconds || 0
  const shown = dragValue ?? position
  const ratio = total ? Math.min(1, shown / total) : 0

  const apply = (clientX: number) => {
    const element = barRef.current
    if (!element || !total) return
    setDragValue(clampRatio(clientX, element) * total)
  }

  const commit = (clientX: number) => {
    const element = barRef.current
    if (!element || !total) return
    seek(clampRatio(clientX, element) * total)
    setDragValue(null)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!total) return
    if (event.key === "ArrowRight") {
      event.preventDefault()
      seek(shown + 5)
    } else if (event.key === "ArrowLeft") {
      event.preventDefault()
      seek(shown - 5)
    } else if (event.key === "Home") {
      event.preventDefault()
      seek(0)
    }
  }

  return (
    <div className="flex min-w-0 flex-1 items-center gap-2.5">
      <span className="w-9 shrink-0 text-right text-[12px] tabular text-fg-2" aria-hidden="true">
        {track ? formatDuration(shown) : "0:00"}
      </span>
      <div
        ref={barRef}
        role="slider"
        tabIndex={track ? 0 : -1}
        aria-label="Seek"
        aria-valuemin={0}
        aria-valuemax={Math.round(total)}
        aria-valuenow={Math.round(shown)}
        aria-valuetext={`${formatDuration(shown)} of ${formatDuration(total)}`}
        aria-disabled={!track}
        className="group relative flex h-8 min-w-0 flex-1 cursor-pointer touch-none items-center select-none"
        onPointerDown={(event: ReactPointerEvent<HTMLDivElement>) => {
          if (!total) return
          event.preventDefault()
          event.currentTarget.setPointerCapture(event.pointerId)
          draggingRef.current = true
          apply(event.clientX)
        }}
        onPointerMove={(event) => {
          if (draggingRef.current) apply(event.clientX)
        }}
        onPointerUp={(event) => {
          if (!draggingRef.current) return
          draggingRef.current = false
          event.currentTarget.releasePointerCapture(event.pointerId)
          commit(event.clientX)
        }}
        onPointerCancel={() => {
          draggingRef.current = false
          setDragValue(null)
        }}
        onKeyDown={onKeyDown}
      >
        <span className="absolute inset-x-0 h-1 rounded-full bg-elev-3" />
        <span className="absolute left-0 h-1 rounded-full bg-fg" style={{ width: `${ratio * 100}%` }} />
        <span
          className={cn(
            "absolute size-3 -translate-x-1/2 rounded-full bg-fg shadow-sm transition-opacity",
            track ? "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100" : "hidden",
            dragValue !== null && "opacity-100",
          )}
          style={{ left: `${ratio * 100}%` }}
        />
      </div>
      <span className="w-9 shrink-0 text-[12px] tabular text-fg-2" aria-hidden="true">
        {track ? formatDuration(total) : "0:00"}
      </span>
    </div>
  )
}

function VolumeControl() {
  const { volume, muted, setVolume, toggleMuted } = usePlayer()
  const trackRef = useRef<HTMLDivElement>(null)
  const draggingRef = useRef(false)
  const shown = muted ? 0 : volume

  const apply = (clientX: number) => {
    const element = trackRef.current
    if (!element) return
    setVolume(clampRatio(clientX, element))
  }

  return (
    <div className="hidden items-center gap-2 xl:flex">
      <button
        type="button"
        aria-label={muted ? "Unmute" : "Mute"}
        aria-pressed={muted}
        onClick={toggleMuted}
        className="flex size-8 items-center justify-center rounded-full text-fg-2 transition-colors hover:bg-elev-2 hover:text-fg"
      >
        {shown === 0 ? <IconVolumeX size={18} /> : <IconVolume size={18} />}
      </button>
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label="Volume"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(shown * 100)}
        className="group relative flex h-8 w-[88px] cursor-pointer touch-none items-center select-none"
        onPointerDown={(event: ReactPointerEvent<HTMLDivElement>) => {
          event.preventDefault()
          event.currentTarget.setPointerCapture(event.pointerId)
          draggingRef.current = true
          apply(event.clientX)
        }}
        onPointerMove={(event) => {
          if (draggingRef.current) apply(event.clientX)
        }}
        onPointerUp={(event) => {
          if (!draggingRef.current) return
          draggingRef.current = false
          event.currentTarget.releasePointerCapture(event.pointerId)
        }}
        onPointerCancel={() => {
          draggingRef.current = false
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight" || event.key === "ArrowUp") {
            event.preventDefault()
            setVolume(volume + 0.05)
          } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
            event.preventDefault()
            setVolume(volume - 0.05)
          }
        }}
      >
        <span className="absolute inset-x-0 h-1 rounded-full bg-elev-3" />
        <span className="absolute left-0 h-1 rounded-full bg-fg-2" style={{ width: `${shown * 100}%` }} />
        <span
          className="absolute size-3 -translate-x-1/2 rounded-full bg-fg opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
          style={{ left: `${shown * 100}%` }}
        />
      </div>
    </div>
  )
}

function QueuePanel({ onClose }: { onClose: () => void }) {
  const { queue, track, playing, play } = usePlayer()
  const current = queue.find((item) => item.id === track?.id) ?? null
  const upcoming = queue.filter((item) => item.id !== track?.id)

  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [onClose])

  return (
    <>
      <button type="button" aria-label="Close queue" className="fixed inset-0 z-40 cursor-default" onClick={onClose} />
      <div className="app-rise absolute bottom-[84px] right-3 z-50 w-[min(340px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-line bg-ink shadow-2xl sm:right-4">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <h2 className="text-[14px] font-semibold">Queue</h2>
          <button
            type="button"
            aria-label="Close queue"
            onClick={onClose}
            className="flex size-8 items-center justify-center rounded-full text-fg-2 transition-colors hover:bg-elev-2 hover:text-fg"
          >
            <IconX size={16} />
          </button>
        </div>
        <ul className="app-scroll max-h-[min(360px,50vh)] overflow-y-auto p-2">
          {current ? (
            <li>
              <button
                type="button"
                onClick={() => play(current, queue)}
                className="flex w-full items-center gap-3 rounded-xl bg-panel px-2 py-2 text-left"
              >
                <span className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-panel-2 text-fg-3">
                  {current.coverUrl ? <img src={current.coverUrl} alt="" className="size-full object-cover" /> : <IconNote size={16} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-semibold">{current.title}</span>
                  <span className="block truncate text-[12px] text-fg-2">Now playing · {current.artistName}</span>
                </span>
                {playing ? <Equalizer className="text-brand" /> : null}
              </button>
            </li>
          ) : null}
          {upcoming.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => play(item, queue)}
                className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-elev"
              >
                <span className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-panel-2 text-fg-3">
                  {item.coverUrl ? <img src={item.coverUrl} alt="" className="size-full object-cover" /> : <IconNote size={16} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-semibold">{item.title}</span>
                  <span className="block truncate text-[12px] text-fg-2">
                    {item.artistName} · {formatDuration(item.durationSeconds)}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}

export function GlobalPlayer() {
  const { track, playing, position, duration, toggle, next, previous } = usePlayer()
  const [queueOpen, setQueueOpen] = useState(false)
  const total = duration || track?.durationSeconds || 0
  const mobileProgress = track && total ? Math.min(100, (position / total) * 100) : 0

  return (
    <section aria-label="Global player" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-ink">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[2px] bg-elev-2 md:hidden">
        <div className="h-full bg-fg" style={{ width: `${mobileProgress}%` }} />
      </div>
      <div className="mx-auto grid h-[72px] max-w-[1500px] grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 sm:px-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)_auto] md:gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_minmax(0,1fr)] xl:gap-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-panel-2 text-fg-3">
            {track?.coverUrl ? (
              <img src={track.coverUrl} alt="" className="size-full object-cover" />
            ) : (
              <IconNote size={20} />
            )}
          </div>
          <div className="min-w-0" aria-live="polite">
            {track ? (
              <>
                <p className="truncate text-[13px] font-semibold leading-5 text-fg">{track.title}</p>
                <p className="truncate text-[12px] leading-4 text-fg-2">{track.artistName}</p>
              </>
            ) : (
              <>
                <p className="truncate text-[13px] font-semibold leading-5 text-fg">Nothing playing</p>
                <p className="truncate text-[12px] leading-4 text-fg-3">Pick a track to start listening</p>
              </>
            )}
          </div>
        </div>

        <div className="hidden min-w-0 flex-col items-center gap-1 md:flex">
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Previous track"
              disabled={!track}
              onClick={previous}
              className="flex size-9 items-center justify-center rounded-full text-fg transition-colors hover:bg-elev-2 disabled:text-fg-4 disabled:hover:bg-transparent"
            >
              <IconSkipBack size={18} />
            </button>
            <button
              type="button"
              aria-label={playing ? "Pause" : "Play"}
              disabled={!track}
              onClick={toggle}
              className={cn(
                "flex size-10 items-center justify-center rounded-full transition-colors",
                track ? "bg-fg text-ink hover:opacity-90" : "bg-elev-2 text-fg-4",
              )}
            >
              {playing ? <IconPause size={18} /> : <IconPlay size={18} className="translate-x-[1px]" />}
            </button>
            <button
              type="button"
              aria-label="Next track"
              disabled={!track}
              onClick={next}
              className="flex size-9 items-center justify-center rounded-full text-fg transition-colors hover:bg-elev-2 disabled:text-fg-4 disabled:hover:bg-transparent"
            >
              <IconSkipForward size={18} />
            </button>
          </div>
          <ProgressBar />
        </div>

        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            aria-label="Toggle playback"
            disabled={!track}
            onClick={toggle}
            className={cn(
              "flex size-10 items-center justify-center rounded-full transition-colors md:hidden",
              track ? "bg-fg text-ink" : "bg-elev-2 text-fg-4",
            )}
          >
            {playing ? <IconPause size={18} /> : <IconPlay size={18} className="translate-x-[1px]" />}
          </button>
          <VolumeControl />
          <button
            type="button"
            aria-label="Queue"
            aria-expanded={queueOpen}
            aria-haspopup="dialog"
            onClick={() => setQueueOpen((open) => !open)}
            className={cn(
              "flex size-9 items-center justify-center rounded-full transition-colors hover:bg-elev-2",
              queueOpen ? "bg-elev-2 text-fg" : "text-fg-2",
            )}
          >
            <IconQueue size={18} />
          </button>
        </div>
      </div>
      {queueOpen ? <QueuePanel onClose={() => setQueueOpen(false)} /> : null}
    </section>
  )
}
