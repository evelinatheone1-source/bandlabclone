"use client"

import { useEffect, useMemo, useRef, type PointerEvent as ReactPointerEvent } from "react"
import { cn } from "@/lib/utils"
import { useStudio } from "../studio-context"
import {
  BEATS_PER_BAR,
  clamp,
  formatBarsBeats,
  formatTime,
  mobilePxPerBeat,
  TRACK_COLORS,
  type Region,
} from "../studio-state"
import { RECORDING_LEVEL_RATE } from "../voice-recorder"
import { IconCrown, IconX } from "../icons"
import { MobileIconTrackMic } from "../mobile-icons"

// The phone capture draws the recording at ~50 CSS px per second with the playhead pinned to the
// horizontal centre: the live clip grows left of the playhead, then stays editable once stopped.
const PX_PER_SECOND = 50
const PLAYHEAD_ANCHOR_X = 200.8

function parseHex(hex: string): [number, number, number] {
  const value = hex.replace("#", "")
  const full = value.length === 3 ? value.split("").map((c) => c + c).join("") : value
  return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)]
}

/** Light clip fill shown while the take is still growing. */
function mixWithWhite(hex: string, weight: number): string {
  const [r, g, b] = parseHex(hex)
  const mix = (channel: number) => Math.round(channel * weight + 255 * (1 - weight))
  return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`
}

function mixWithInk(hex: string, weight: number): string {
  const [r, g, b] = parseHex(hex)
  const mix = (channel: number) => Math.round(channel * weight + 8 * (1 - weight))
  return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`
}

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2))
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

interface ClipGeometry {
  startSec: number
  endSec: number
  recording: boolean
  region?: Region
  assetPeaks?: Float32Array
  assetDuration?: number
}

export function MobileRecordingView({ onClose, trackId }: { onClose: () => void; trackId?: string }) {
  const { doc, ui, dispatch, actions, recorder, getAudio, playheadBeatsRef, showNotice, updateUi } = useStudio()

  const track =
    doc.tracks.find((candidate) => candidate.id === (trackId ?? ui.recordingViewTrackId ?? doc.selectedTrackId)) ??
    doc.tracks[0]
  const color = track?.color ?? TRACK_COLORS[1]

  const laneRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const rulerTrackRef = useRef<HTMLDivElement | null>(null)
  const timeMainRef = useRef<HTMLSpanElement | null>(null)
  const timeTenthsRef = useRef<HTMLSpanElement | null>(null)
  const leftHandleRef = useRef<HTMLButtonElement | null>(null)
  const rightHandleRef = useRef<HTMLButtonElement | null>(null)
  const frameRef = useRef(0)
  const clipPxRef = useRef({ left: 0, right: 0 })
  const trimRef = useRef<{
    side: "start" | "end"
    pointerId: number
    startX: number
    startBeat: number
    length: number
  } | null>(null)

  const region: Region | undefined = useMemo(() => {
    if (!track) return undefined
    if (ui.selectedRegionId) {
      const selected = track.regions.find((candidate) => candidate.id === ui.selectedRegionId)
      if (selected) return selected
    }
    return track.regions[track.regions.length - 1]
  }, [track, ui.selectedRegionId])

  const pxPerBeat = mobilePxPerBeat(doc.pxPerBeat)
  const barWidth = BEATS_PER_BAR * pxPerBeat

  // Frame loop reads everything from refs so only the canvas repaints while time passes.
  const stateRef = useRef({ doc, ui, track, region, color, pxPerBeat, barWidth })
  stateRef.current = { doc, ui, track, region, color, pxPerBeat, barWidth }

  useEffect(() => {
    const paint = () => {
      const lane = laneRef.current
      const canvas = canvasRef.current
      if (lane && canvas) {
        const dpr = window.devicePixelRatio || 1
        const width = Math.max(1, lane.clientWidth)
        const height = Math.max(1, lane.clientHeight)
        const pixelWidth = Math.round(width * dpr)
        const pixelHeight = Math.round(height * dpr)
        if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
          canvas.width = pixelWidth
          canvas.height = pixelHeight
        }
        const ctx = canvas.getContext("2d")
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
          ctx.clearRect(0, 0, width, height)

          const { doc: currentDoc, ui: currentUi, color: currentColor, region: currentRegion } = stateRef.current
          const seconds = (playheadBeatsRef.current * 60) / currentDoc.bpm
          const center = width / 2
          const mid = height / 2

          // Thin centre line in the track colour, like the capture.
          const [r, g, b] = parseHex(currentColor)
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.55)`
          ctx.fillRect(0, Math.round(mid), width, 1)

          const beatsPerSecond = currentDoc.bpm / 60
          const startBeat = currentUi.recordingStartBeat ?? 0
          let geometry: ClipGeometry | null = null
          if (currentUi.recording) {
            geometry = {
              startSec: startBeat / beatsPerSecond,
              endSec: seconds,
              recording: true,
            }
          } else if (currentRegion) {
            const asset = currentRegion.bufferId ? getAudio().assets.get(currentRegion.bufferId) : undefined
            const startSec = currentRegion.start / beatsPerSecond
            const regionSec = currentRegion.length / beatsPerSecond
            const durationSec = Math.min(regionSec, asset?.duration ?? regionSec)
            geometry = {
              startSec,
              endSec: startSec + durationSec,
              recording: false,
              region: currentRegion,
              assetPeaks: asset?.peaks,
              assetDuration: asset?.duration,
            }
          }

          if (geometry) {
            const x0 = center + (geometry.startSec - seconds) * PX_PER_SECOND
            const x1 = center + (geometry.endSec - seconds) * PX_PER_SECOND
            const clipWidth = Math.max(0, x1 - x0)
            const clipHeight = Math.min(300, height * 0.72)
            const top = mid - clipHeight / 2
            clipPxRef.current = { left: x0, right: x1 }

            if (clipWidth > 0.5) {
              ctx.save()
              roundedRect(ctx, x0, top, clipWidth, clipHeight, 8)
              ctx.fillStyle = geometry.recording ? mixWithWhite(currentColor, 0.26) : mixWithInk(currentColor, 0.46)
              ctx.fill()
              ctx.clip()

              const half = clipHeight / 2 - 6
              if (geometry.recording) {
                // Live waveform from the microphone analyser: one bar per 1/40s bucket.
                const levels = recorder.levels
                const peak = Math.max(recorder.levelPeak, 0.02)
                const pxPerBucket = PX_PER_SECOND / RECORDING_LEVEL_RATE
                const barWidthPx = Math.max(1.1, pxPerBucket * 0.72)
                ctx.fillStyle = currentColor
                for (let index = 0; index < levels.length; index++) {
                  const bucketX = center + (geometry.startSec + index / RECORDING_LEVEL_RATE - seconds) * PX_PER_SECOND
                  if (bucketX < x0 - 2 || bucketX > x1 + 2) continue
                  const amplitude = Math.pow(Math.min(1, levels[index] / peak), 1.15)
                  const halfHeight = Math.max(0.6, amplitude * half)
                  ctx.fillRect(bucketX, mid - halfHeight, barWidthPx, halfHeight * 2)
                }
              } else if (geometry.assetPeaks && geometry.assetDuration && geometry.assetDuration > 0) {
                // Real peaks of the decoded take, drawn column by column inside the clip.
                const peaks = geometry.assetPeaks
                const fromX = Math.max(x0, 0)
                const toX = Math.min(x1, width)
                ctx.fillStyle = currentColor
                for (let x = Math.floor(fromX); x < toX; x++) {
                  const t = seconds + (x - center) / PX_PER_SECOND
                  const relative = (t - geometry.startSec) / geometry.assetDuration
                  if (relative < 0 || relative >= 1) continue
                  const index = Math.min(peaks.length - 1, Math.floor(relative * peaks.length))
                  const amplitude = Math.pow(Math.min(1, peaks[index]), 1.35)
                  const halfHeight = Math.max(0.5, amplitude * half)
                  ctx.fillRect(x, mid - halfHeight, 1, halfHeight * 2)
                }
              }
              ctx.restore()

              if (!geometry.recording) {
                ctx.save()
                roundedRect(ctx, x0 + 1.25, top + 1.25, clipWidth - 2.5, clipHeight - 2.5, 7)
                ctx.strokeStyle = "#ffffff"
                ctx.lineWidth = 2.5
                ctx.stroke()
                ctx.restore()
              }
            }
          }

          // Trim handles follow the clip edges once the take is stopped.
          const showHandles = !currentUi.recording && Boolean(currentRegion)
          const left = leftHandleRef.current
          const right = rightHandleRef.current
          if (left && right) {
            const { left: clipLeft, right: clipRight } = clipPxRef.current
            left.style.left = `${clipLeft}px`
            right.style.left = `${clipRight}px`
            left.style.top = `${mid}px`
            right.style.top = `${mid}px`
            left.style.opacity = showHandles ? "1" : "0"
            right.style.opacity = showHandles ? "1" : "0"
            left.style.pointerEvents = showHandles ? "auto" : "none"
            right.style.pointerEvents = showHandles ? "auto" : "none"
          }
        }
      }

      // Ruler slides with the playhead so the bar numbers track the transport.
      const { doc: currentDoc, pxPerBeat: ppb } = stateRef.current
      if (rulerTrackRef.current) {
        const offset = PLAYHEAD_ANCHOR_X - playheadBeatsRef.current * ppb
        rulerTrackRef.current.style.transform = `translate3d(${offset}px, 0, 0)`
      }
      const seconds = (playheadBeatsRef.current * 60) / currentDoc.bpm
      const mode = stateRef.current.ui.timeMode === "time"
      const text = mode ? formatTime(seconds) : formatBarsBeats(playheadBeatsRef.current)
      if (timeMainRef.current) timeMainRef.current.textContent = mode ? text.slice(0, -2) : text
      if (timeTenthsRef.current) timeTenthsRef.current.textContent = mode ? text.slice(-2) : ""

      frameRef.current = requestAnimationFrame(paint)
    }
    frameRef.current = requestAnimationFrame(paint)
    return () => cancelAnimationFrame(frameRef.current)
  }, [getAudio, playheadBeatsRef, recorder])

  // The pipeline starts at the playhead, so the timecode runs on from there.
  const rulerBars = useMemo(() => {
    const list: number[] = []
    for (let bar = 0; bar < Math.max(doc.projectBars, 1); bar++) list.push(bar)
    return list
  }, [doc.projectBars])

  const beginTrim = (side: "start" | "end") => (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!region || ui.recording) return
    if (event.pointerType === "mouse" && event.button !== 0) return
    event.stopPropagation()
    event.preventDefault()
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // Synthetic pointers cannot be captured; moves still bubble to the handle.
    }
    trimRef.current = {
      side,
      pointerId: event.pointerId,
      startX: event.clientX,
      startBeat: region.start,
      length: region.length,
    }
  }

  const moveTrim = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = trimRef.current
    if (!drag || !track) return
    const deltaBeats = ((event.clientX - drag.startX) / PX_PER_SECOND) * (doc.bpm / 60)
    const minLength = BEATS_PER_BAR / 16
    if (drag.side === "end") {
      const nextLength = Math.max(minLength, drag.length + deltaBeats)
      dispatch({
        type: "RESIZE_REGION",
        trackId: track.id,
        regionId: region?.id ?? "",
        start: drag.startBeat,
        length: nextLength,
        mergeKey: `recording-trim-${region?.id}`,
      })
    } else {
      const endBeat = drag.startBeat + drag.length
      const nextStart = clamp(drag.startBeat + deltaBeats, 0, endBeat - minLength)
      dispatch({
        type: "RESIZE_REGION",
        trackId: track.id,
        regionId: region?.id ?? "",
        start: nextStart,
        length: endBeat - nextStart,
        mergeKey: `recording-trim-${region?.id}`,
      })
    }
  }

  const endTrim = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = trimRef.current
    if (!drag) return
    trimRef.current = null
    try {
      if (event.currentTarget.hasPointerCapture(drag.pointerId)) {
        event.currentTarget.releasePointerCapture(drag.pointerId)
      }
    } catch {
      // ignore
    }
    dispatch({ type: "END_MERGE" })
  }

  // Dragging the lane pans the recording, so long takes can be inspected after stopping.
  const scrubRef = useRef<{ pointerId: number; lastX: number } | null>(null)
  const onLanePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (ui.recording) return
    if (event.pointerType === "mouse" && event.button !== 0) return
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // Synthetic pointers cannot be captured; moves still bubble to the lane.
    }
    scrubRef.current = { pointerId: event.pointerId, lastX: event.clientX }
  }
  const onLanePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const scrub = scrubRef.current
    if (!scrub || scrub.pointerId !== event.pointerId) return
    const dx = event.clientX - scrub.lastX
    if (Math.abs(dx) < 1) return
    scrub.lastX = event.clientX
    actions.seek(playheadBeatsRef.current - (dx / PX_PER_SECOND) * (doc.bpm / 60))
  }
  const onLanePointerEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!scrubRef.current || scrubRef.current.pointerId !== event.pointerId) return
    scrubRef.current = null
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
    } catch {
      // ignore
    }
  }

  if (!track) return null

  const recording = ui.recording
  const title = track.name || (track.kind === "voice" ? "Voice/Audio" : `Track ${doc.tracks.indexOf(track) + 1}`)
  const disabled = recording ? "opacity-40" : "active:bg-white/10"

  return (
    <div className="relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden bg-ink text-fg">
      {/* Ruler band, identical chrome to the timeline so the screen reads as the same editor. */}
      <div className="relative h-6 shrink-0 overflow-hidden">
        <div ref={rulerTrackRef} className="absolute top-0 left-0 h-full" style={{ willChange: "transform" }}>
          {rulerBars.map((bar) => {
            const x = bar * barWidth
            return (
              <span key={bar}>
                <span aria-hidden="true" className="absolute top-0 h-[22.7px] w-px bg-[#768293]" style={{ left: x }} />
                <span
                  aria-hidden="true"
                  className="absolute top-[1.5px] text-[10px] leading-none font-medium tracking-[0.02em] text-[#8b98ab] tabular-nums"
                  style={{ left: x + 3.4 }}
                >
                  {bar + 1}
                </span>
                {[1, 2, 3].map((beat) => (
                  <span
                    key={beat}
                    aria-hidden="true"
                    className="absolute top-[18px] h-[4.7px] w-px bg-[#768293]/60"
                    style={{ left: x + beat * pxPerBeat }}
                  />
                ))}
              </span>
            )
          })}
        </div>
        <span aria-hidden="true" className="absolute top-0 left-0 z-10 h-6 w-14 bg-ink" />
        <button
          type="button"
          aria-label="Switch between time and bars"
          title="Time display"
          onClick={() => updateUi({ timeMode: ui.timeMode === "time" ? "beats" : "time" })}
          className="absolute top-0 left-0 z-20 flex h-6 w-[56px] items-center pl-[6.7px] text-left text-[12px] leading-none font-medium tracking-[0.01em] text-fg tabular-nums"
        >
          <span ref={timeMainRef} suppressHydrationWarning>
            {formatTime((doc.playhead * 60) / doc.bpm).slice(0, -2)}
          </span>
          <span ref={timeTenthsRef} className="text-white/50" suppressHydrationWarning>
            {formatTime((doc.playhead * 60) / doc.bpm).slice(-2)}
          </span>
        </button>
      </div>

      {/* Track heading row: name, takes, info and close. */}
      <div className="flex h-[48px] shrink-0 items-center gap-2 pr-3 pl-3">
        <span style={{ color }} aria-hidden="true">
          <MobileIconTrackMic size={22} />
        </span>
        <span className="min-w-0 truncate text-[15px] leading-5 font-semibold text-fg">{title}</span>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <button
            type="button"
            aria-label="Takes"
            title="Takes"
            disabled={recording}
            onClick={() => showNotice("Every take on this track is saved on the timeline.")}
            className={cn(
              "relative flex h-8 items-center gap-1.5 rounded-full bg-panel-2 px-3 text-[13px] leading-none font-medium text-fg",
              disabled,
            )}
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <rect x="2" y="2.5" width="12" height="2.2" rx="1.1" fill="currentColor" />
              <rect x="2" y="6.9" width="12" height="2.2" rx="1.1" fill="currentColor" />
              <rect x="2" y="11.3" width="12" height="2.2" rx="1.1" fill="currentColor" />
            </svg>
            Takes
            <span
              aria-hidden="true"
              className="absolute -top-[5px] -right-[3px] flex size-[15px] items-center justify-center rounded-full bg-[#f5b11a] text-[#0f1113]"
            >
              <IconCrown size={9} />
            </span>
          </button>
          <button
            type="button"
            aria-label="Track info"
            title="Track info"
            disabled={recording}
            onClick={() => actions.openPanel("editor")}
            className={cn("flex size-8 items-center justify-center rounded-full bg-panel-2 text-fg", disabled)}
          >
            <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <circle cx="8" cy="8" r="6.6" stroke="currentColor" strokeWidth="1.4" />
              <circle cx="8" cy="5" r="0.9" fill="currentColor" />
              <rect x="7.2" y="7" width="1.6" height="4.4" rx="0.8" fill="currentColor" />
            </svg>
          </button>
          <button
            type="button"
            aria-label="Close recording view"
            title="Close"
            disabled={recording}
            onClick={onClose}
            className={cn("flex size-8 items-center justify-center rounded-full text-fg", disabled)}
          >
            <IconX size={19} />
          </button>
        </div>
      </div>

      {/* The big lane: fixed centre playhead, live clip growing left, editable clip after stopping. */}
      <div
        ref={laneRef}
        onPointerDown={onLanePointerDown}
        onPointerMove={onLanePointerMove}
        onPointerUp={onLanePointerEnd}
        onPointerCancel={onLanePointerEnd}
        className="relative min-h-0 flex-1 touch-none overflow-hidden"
      >
        <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 size-full" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 bottom-0 left-1/2 z-10 w-0 -translate-x-1/2"
        >
          <span className="absolute top-0 left-0 size-[6.8px] -translate-x-1/2 rounded-full bg-white" />
          <span className="absolute top-[4px] bottom-[4px] left-0 w-px -translate-x-1/2 bg-white" />
          <span className="absolute bottom-0 left-0 size-[6.8px] -translate-x-1/2 rounded-full bg-white" />
        </div>
        <button
          ref={leftHandleRef}
          type="button"
          aria-label={`Trim ${title} start`}
          onPointerDown={beginTrim("start")}
          onPointerMove={moveTrim}
          onPointerUp={endTrim}
          onPointerCancel={endTrim}
          className="absolute z-20 size-[20.5px] -translate-x-1/2 -translate-y-1/2 touch-none rounded-full bg-white opacity-0 outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
          style={{ cursor: "ew-resize" }}
        />
        <button
          ref={rightHandleRef}
          type="button"
          aria-label={`Trim ${title} end`}
          onPointerDown={beginTrim("end")}
          onPointerMove={moveTrim}
          onPointerUp={endTrim}
          onPointerCancel={endTrim}
          className="absolute z-20 size-[20.5px] -translate-x-1/2 -translate-y-1/2 touch-none rounded-full bg-white opacity-0 outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
          style={{ cursor: "ew-resize" }}
        />
      </div>
    </div>
  )
}
