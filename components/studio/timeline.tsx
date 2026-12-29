"use client"

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type DragEvent,
  type PointerEvent as ReactPointerEvent,
} from "react"
import { cn } from "@/lib/utils"
import { IconNotePlus, IconSnap, IconZoomIn, IconZoomOut } from "./icons"
import { useStudio } from "./studio-context"
import { LiveRecordingWaveform } from "./live-recording-waveform"
import { BEATS_PER_BAR, TRACK_COLORS, trackHeight, type Region, type Track } from "./studio-state"

const RULER_HEIGHT = 40
const REGION_HEIGHT = 77

function drawWaveform(
  canvas: HTMLCanvasElement,
  peaks: Float32Array,
  width: number,
  height: number,
  color: string,
) {
  const dpr = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1
  canvas.width = Math.max(1, Math.floor(width * dpr))
  canvas.height = Math.max(1, Math.floor(height * dpr))
  const ctx = canvas.getContext("2d")
  if (!ctx) return
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, width, height)
  ctx.fillStyle = color
  const mid = height / 2
  const buckets = peaks.length
  for (let x = 0; x < width; x++) {
    const from = Math.floor((x / width) * buckets)
    const to = Math.max(from + 1, Math.floor(((x + 1) / width) * buckets))
    let peak = 0
    for (let i = from; i < to; i++) {
      if (peaks[i] > peak) peak = peaks[i]
    }
    if (peak <= 0.002) continue
    const barHeight = Math.max(1, peak * (height - 2))
    ctx.fillRect(x, mid - barHeight / 2, 1, barHeight)
  }
}

function RegionBlock({
  track,
  region,
  selected,
}: {
  track: Track
  region: Region
  selected: boolean
}) {
  const { doc, dispatch, actions, getAudio, updateUi } = useStudio()
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const dragRef = useRef<{
    mode: "move" | "resize"
    startX: number
    start: number
    length: number
  } | null>(null)

  const width = Math.max(4, region.length * doc.pxPerBeat)
  const left = region.start * doc.pxPerBeat
  const color = track.color ?? TRACK_COLORS[1]
  const asset = region.bufferId ? getAudio().assets.get(region.bufferId) : undefined

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !asset) return
    drawWaveform(canvas, asset.peaks, width, REGION_HEIGHT - 16, color)
  }, [asset, color, width])

  const roundBeat = useCallback(
    (beat: number) => (doc.snap ? Math.round(beat * 4) / 4 : beat),
    [doc.snap],
  )

  const beginDrag = (event: ReactPointerEvent<HTMLElement>, mode: "move" | "resize") => {
    if (event.button !== 0) return
    event.stopPropagation()
    event.preventDefault()
    actions.selectRegion(track.id, region.id)
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = {
      mode,
      startX: event.clientX,
      start: region.start,
      length: region.length,
    }
  }

  const moveDrag = (event: ReactPointerEvent<HTMLElement>) => {
    const drag = dragRef.current
    if (!drag) return
    const deltaBeats = (event.clientX - drag.startX) / doc.pxPerBeat
    if (drag.mode === "move") {
      const nextStart = Math.max(0, roundBeat(drag.start + deltaBeats))
      dispatch({
        type: "MOVE_REGION",
        trackId: track.id,
        regionId: region.id,
        start: nextStart,
        mergeKey: `move-${region.id}`,
      })
    } else {
      const nextLength = Math.max(0.25, roundBeat(drag.length + deltaBeats))
      dispatch({
        type: "RESIZE_REGION",
        trackId: track.id,
        regionId: region.id,
        start: drag.start,
        length: nextLength,
        mergeKey: `resize-${region.id}`,
      })
    }
  }

  const endDrag = (event: ReactPointerEvent<HTMLElement>) => {
    if (!dragRef.current) return
    dragRef.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    dispatch({ type: "END_MERGE" })
  }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`${region.name || track.name || "Region"} region`}
      aria-pressed={selected}
      title={`${track.name || "Region"}`}
      onPointerDown={(event) => beginDrag(event, "move")}
      onPointerMove={moveDrag}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onDoubleClick={(event) => {
        event.stopPropagation()
        actions.openPanel("editor")
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault()
          actions.selectRegion(track.id, region.id)
        }
      }}
      className={cn(
        "absolute top-[2px] touch-none select-none overflow-hidden rounded-[4px] border-t-2",
        selected
          ? "ring-[1.5px] ring-inset ring-[rgba(255,255,255,0.9)]"
          : "hover:ring-1 hover:ring-inset hover:ring-[rgba(255,255,255,0.35)]",
      )}
      style={{
        left,
        width,
        height: REGION_HEIGHT,
        backgroundColor: `${color}66`,
        borderTopColor: color,
      }}
    >
      <div className="flex h-4 items-center rounded-t-[4px] px-1">
        <input
          type="text"
          aria-label="Region name"
          placeholder=" "
          maxLength={40}
          value={region.name}
          onPointerDown={(event) => event.stopPropagation()}
          onDoubleClick={(event) => event.stopPropagation()}
          onChange={(event) =>
            dispatch({
              type: "RENAME_REGION",
              trackId: track.id,
              regionId: region.id,
              name: event.target.value,
              mergeKey: `rename-${region.id}`,
            })
          }
          className="h-3 w-full min-w-0 truncate rounded-[2px] bg-transparent px-1 text-[10px] font-medium leading-none text-fg outline-none focus-visible:bg-[rgba(0,0,0,0.35)]"
        />
      </div>

      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-4"
        style={{ width, height: REGION_HEIGHT - 16 }}
      />

      {selected ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-1 top-1/2 h-3 w-3 -translate-y-1/2 rounded-[3px] bg-fg"
        />
      ) : null}

      <div
        role="presentation"
        title="Drag to trim region"
        onPointerDown={(event) => beginDrag(event, "resize")}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onDoubleClick={(event) => event.stopPropagation()}
        className="absolute inset-y-0 right-0 w-2 cursor-ew-resize touch-none"
      />
    </div>
  )
}

function TrackLane({ track }: { track: Track }) {
  const { doc, ui, actions } = useStudio()
  const selectedTrack = doc.selectedTrackId === track.id
  const height = trackHeight(track)

  return (
    <div
      className={cn(
        "relative w-full border-b border-line",
        selectedTrack && "bg-[rgba(194,215,242,0.035)]",
      )}
      style={{ height }}
      onPointerDown={(event) => {
        if (event.button !== 0) return
        actions.selectTrack(track.id)
        const rect = event.currentTarget.getBoundingClientRect()
        const beat = (event.clientX - rect.left) / doc.pxPerBeat
        actions.seek(Math.max(0, beat), { snap: doc.snap })
      }}
    >
      {selectedTrack || ui.recordingTrackId === track.id ? (
        <LiveRecordingWaveform
          trackId={track.id}
          recording={ui.recording}
          recordingTrackId={ui.recordingTrackId}
          startPx={(ui.recordingStartBeat ?? 0) * doc.pxPerBeat}
          color={track.color ?? TRACK_COLORS[1]}
        />
      ) : null}
      {track.regions.map((region) => (
        <RegionBlock
          key={region.id}
          track={track}
          region={region}
          selected={ui.selectedRegionId === region.id}
        />
      ))}
    </div>
  )
}

export function Timeline() {
  const { doc, dispatch, actions, ui, playheadElRef, updateUi } = useStudio()
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const scrubbingRef = useRef(false)
  const [dropOver, setDropOver] = useState(false)

  const totalBeats = doc.projectBars * BEATS_PER_BAR
  const contentWidth = totalBeats * doc.pxPerBeat
  const barWidth = BEATS_PER_BAR * doc.pxPerBeat

  const bars = useMemo(
    () => Array.from({ length: doc.projectBars }, (_, index) => index),
    [doc.projectBars],
  )

  const seekFromClientX = useCallback(
    (clientX: number, ruler: HTMLElement) => {
      const rect = ruler.getBoundingClientRect()
      const beat = (clientX - rect.left) / doc.pxPerBeat
      actions.seek(Math.max(0, beat), { snap: doc.snap })
    },
    [actions, doc.pxPerBeat, doc.snap],
  )

  const beatFromClientX = useCallback(
    (clientX: number) => {
      const el = scrollRef.current
      if (!el) return 0
      const rect = el.getBoundingClientRect()
      const x = clientX - rect.left + el.scrollLeft
      return Math.max(0, x / doc.pxPerBeat)
    },
    [doc.pxPerBeat],
  )

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDropOver(false)
    updateUi({ dropActive: false })
    const files = Array.from(event.dataTransfer.files ?? [])
    if (!files.length) return
    const beat = doc.snap
      ? Math.round(beatFromClientX(event.clientX) * 4) / 4
      : beatFromClientX(event.clientX)
    void actions.importFiles(files, beat)
  }

  return (
    <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
      <div ref={scrollRef} className="studio-scroll relative min-h-0 flex-1 overflow-auto">
        <div className="relative" style={{ width: contentWidth, minHeight: "100%" }}>
          <div
            className="studio-track-grid sticky top-0 z-30 h-10 cursor-text select-none bg-panel"
            style={{
              backgroundSize: `${barWidth}px 100%, ${doc.pxPerBeat}px 100%`,
            }}
            onPointerDown={(event) => {
              if (event.button !== 0) return
              event.preventDefault()
              event.currentTarget.setPointerCapture(event.pointerId)
              scrubbingRef.current = true
              seekFromClientX(event.clientX, event.currentTarget)
            }}
            onPointerMove={(event) => {
              if (scrubbingRef.current) seekFromClientX(event.clientX, event.currentTarget)
            }}
            onPointerUp={(event) => {
              scrubbingRef.current = false
              if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                event.currentTarget.releasePointerCapture(event.pointerId)
              }
            }}
            onPointerCancel={() => {
              scrubbingRef.current = false
            }}
          >
            <div
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute left-0 top-0 h-5",
                doc.cycle ? "bg-[rgba(241,44,24,0.38)]" : "bg-[rgba(241,44,24,0.2)]",
              )}
              style={{
                transform: `translate3d(${doc.cycleStart * doc.pxPerBeat}px, 0, 0)`,
                width: Math.max(0, (doc.cycleEnd - doc.cycleStart) * doc.pxPerBeat),
              }}
            />

            {bars.map((bar) => (
              <span
                key={bar}
                className="pointer-events-none absolute top-[2px] block text-[12px] leading-4 text-fg-2 tabular"
                style={{ left: bar * barWidth + 4 }}
              >
                {bar + 1}
              </span>
            ))}
          </div>

          <div className="relative w-full">
            <div
              className="studio-track-grid w-full"
              style={{
                backgroundSize: `${barWidth}px 100%, ${doc.pxPerBeat}px 100%`,
              }}
            >
              {doc.tracks.map((track) => (
                <TrackLane key={track.id} track={track} />
              ))}
            </div>

            <div
              role="button"
              tabIndex={0}
              title="Add audio files"
              onClick={actions.openFilePicker}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault()
                  actions.openFilePicker()
                }
              }}
              onDragOver={(event) => {
                event.preventDefault()
                if (!dropOver) {
                  setDropOver(true)
                  updateUi({ dropActive: true })
                }
              }}
              onDragLeave={() => {
                setDropOver(false)
                updateUi({ dropActive: false })
              }}
              onDrop={onDrop}
              className={cn(
                "sticky left-3 mt-1.5 flex h-[70px] w-[calc(100vw-320px)] cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed transition-colors",
                dropOver ? "border-accent bg-[rgba(180,0,255,0.12)]" : "border-line",
              )}
            >
              <IconNotePlus size={26} className="text-fg-2" />
              <span className="text-[16px] leading-6 text-fg">
                Drop a loop or an audio/MIDI/video file
              </span>
            </div>
          </div>

          <div
            ref={playheadElRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-40 w-0 will-change-transform [contain:layout_style]"
            style={{ transform: `translate3d(${doc.playhead * doc.pxPerBeat}px, 0, 0)` }}
          >
            <span className="absolute left-0 top-[33px] size-[10px] -translate-x-1/2 rounded-full bg-fg" />
            <span className="absolute bottom-0 left-0 top-10 w-px -translate-x-1/2 bg-fg" />
          </div>
        </div>
      </div>

      <div
        className="studio-ruler-buttons top-0 z-50"
        style={{ "--ruler-buttons-button-size": "40px" } as CSSProperties}
      >
        <button
          type="button"
          title="Snap to Grid (G)"
          aria-label="Snap to grid"
          aria-pressed={doc.snap}
          onClick={() => dispatch({ type: "TOGGLE_SNAP" })}
          className="studio-ruler-button"
        >
          <IconSnap size={16} />
        </button>
        <button
          type="button"
          title="Zoom Out (⌘ + -)"
          aria-label="Zoom out"
          onClick={() => dispatch({ type: "ZOOM", dir: -1 })}
          className="studio-ruler-button"
        >
          <IconZoomOut size={16} />
        </button>
        <button
          type="button"
          title="Zoom In (⌘ + +)"
          aria-label="Zoom in"
          onClick={() => dispatch({ type: "ZOOM", dir: 1 })}
          className="studio-ruler-button"
        >
          <IconZoomIn size={16} />
        </button>
      </div>
    </div>
  )
}

export { RULER_HEIGHT }
