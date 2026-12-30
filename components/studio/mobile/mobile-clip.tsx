"use client"

import { memo, useEffect, useRef, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react"
import { cn } from "@/lib/utils"
import { useStudio } from "../studio-context"
import { BEATS_PER_BAR, clamp, type Region, type Track } from "../studio-state"
import { CLIP_HEIGHT, CLIP_INSET, PLAYHEAD_ANCHOR_X, withAlpha } from "./geometry"
import { MobileWaveform } from "./mobile-waveform"

const MIN_LENGTH_BEATS = 1 / BEATS_PER_BAR
/** Touch hold required before a clip can be lifted off its track. */
const LONG_PRESS_MS = 260
const DRAG_THRESHOLD_PX = 5

function capturePointer(element: Element, pointerId: number) {
  try {
    ;(element as HTMLElement).setPointerCapture(pointerId)
  } catch {
    // Synthetic or already-released pointers cannot be captured; moves still bubble to the element.
  }
}

function releasePointer(element: Element, pointerId: number) {
  try {
    const target = element as HTMLElement
    if (target.hasPointerCapture(pointerId)) target.releasePointerCapture(pointerId)
  } catch {
    // ignore
  }
}

// Drag feedback is written straight to the DOM so the clip tracks the finger without waiting for React.
function paintDragState(el: HTMLElement, lifted: boolean) {
  el.dataset.dragging = "true"
  el.style.zIndex = "40"
  el.style.willChange = "transform"
  el.style.boxShadow = lifted ? "0 16px 32px rgba(0,0,0,0.6)" : "0 6px 16px rgba(0,0,0,0.45)"
  if (lifted) {
    el.dataset.lifted = "true"
    el.style.outline = "2px solid rgba(255,255,255,0.95)"
    el.style.outlineOffset = "1px"
  }
}

function clearDragState(el: HTMLElement) {
  delete el.dataset.dragging
  delete el.dataset.lifted
  el.style.zIndex = ""
  el.style.willChange = ""
  el.style.boxShadow = ""
  el.style.outline = ""
  el.style.outlineOffset = ""
  el.style.transform = ""
}

interface DragState {
  pointerId: number
  startX: number
  startY: number
  originStart: number
  /** Long-press (or mouse) has lifted the clip: it may now cross into other tracks by colour. */
  lifted: boolean
  moved: boolean
  dx: number
  dy: number
  targetRow: number
  timer: number | null
  element: HTMLElement
}

interface TrimState {
  pointerId: number
  startX: number
  start: number
  length: number
  moved: boolean
  side: "start" | "end"
}

export const MobileClip = memo(function MobileClip({
  track,
  region,
  color,
  pxPerBeat,
  selected,
  linked,
  trimActive,
  rowIndex,
  trackAtClientY,
  onHoverRow,
}: {
  track: Track
  region: Region
  color: string
  pxPerBeat: number
  selected: boolean
  linked: boolean
  trimActive: boolean
  rowIndex: number
  trackAtClientY: (clientY: number) => number
  onHoverRow: (row: number | null) => void
}) {
  const { doc, dispatch, actions, getAudio } = useStudio()
  const dragRef = useRef<DragState | null>(null)
  const trimDrag = useRef<TrimState | null>(null)

  const width = Math.max(8, region.length * pxPerBeat)
  const left = PLAYHEAD_ANCHOR_X + region.start * pxPerBeat
  const asset = region.bufferId ? getAudio().assets.get(region.bufferId) : undefined
  const highlighted = selected || linked
  const title = region.name || track.name || "Clip"

  useEffect(() => {
    return () => {
      const drag = dragRef.current
      if (drag?.timer != null) window.clearTimeout(drag.timer)
    }
  }, [])

  const snapBeat = (beats: number) => (doc.snap ? Math.round(beats * 4) / 4 : beats)

  const onMovePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return
    if (dragRef.current) return
    event.stopPropagation()
    actions.selectRegion(track.id, region.id)
    capturePointer(event.currentTarget, event.pointerId)
    const state: DragState = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originStart: region.start,
      lifted: event.pointerType === "mouse",
      moved: false,
      dx: 0,
      dy: 0,
      targetRow: rowIndex,
      timer: null,
      element: event.currentTarget,
    }
    dragRef.current = state
    if (!state.lifted) {
      state.timer = window.setTimeout(() => {
        const drag = dragRef.current
        if (!drag || drag.moved) return
        drag.timer = null
        drag.lifted = true
        paintDragState(drag.element, true)
        navigator.vibrate?.(8)
      }, LONG_PRESS_MS)
    }
  }

  const onMovePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    const dx = event.clientX - drag.startX
    const dy = event.clientY - drag.startY
    if (!drag.moved) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return
      drag.moved = true
      if (drag.timer !== null) {
        window.clearTimeout(drag.timer)
        drag.timer = null
      }
      paintDragState(drag.element, drag.lifted)
    }
    drag.dx = dx
    if (drag.lifted) {
      drag.dy = dy
      const target = trackAtClientY(event.clientY)
      if (target !== drag.targetRow) {
        drag.targetRow = target
        onHoverRow(target === rowIndex ? null : target)
      }
      drag.element.style.transform = `translate3d(${dx}px, ${dy}px, 0)`
    } else {
      // A quick drag stays on its own track; holding lifts the clip so it can cross into another one.
      drag.element.style.transform = `translate3d(${dx}px, 0, 0)`
    }
  }

  const endMoveDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    dragRef.current = null
    if (drag.timer !== null) window.clearTimeout(drag.timer)
    releasePointer(event.currentTarget, drag.pointerId)
    onHoverRow(null)

    if (drag.moved) {
      const nextStart = Math.max(0, snapBeat(drag.originStart + drag.dx / pxPerBeat))
      const targetTrack = drag.lifted ? doc.tracks[clamp(drag.targetRow, 0, doc.tracks.length - 1)] : track
      if (targetTrack && (targetTrack.id !== track.id || nextStart !== region.start)) {
        dispatch({
          type: "MOVE_REGION_TO_TRACK",
          fromTrackId: track.id,
          toTrackId: targetTrack.id,
          regionId: region.id,
          start: nextStart,
        })
        if (targetTrack.id !== track.id) actions.selectRegion(targetTrack.id, region.id)
      }
    }
    // The reducer renders the clip at its new home in the same frame, so the transform can be dropped now.
    clearDragState(drag.element)
  }

  const beginTrim = (side: "start" | "end") => (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return
    event.stopPropagation()
    event.preventDefault()
    actions.selectRegion(track.id, region.id)
    capturePointer(event.currentTarget, event.pointerId)
    trimDrag.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      start: region.start,
      length: region.length,
      moved: false,
      side,
    }
  }

  const moveTrim = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = trimDrag.current
    if (!drag) return
    const delta = (event.clientX - drag.startX) / pxPerBeat
    if (!drag.moved && Math.abs(event.clientX - drag.startX) < 3) return
    drag.moved = true
    if (drag.side === "end") {
      const nextLength = Math.max(MIN_LENGTH_BEATS, snapBeat(drag.length + delta))
      if (nextLength === region.length) return
      dispatch({
        type: "RESIZE_REGION",
        trackId: track.id,
        regionId: region.id,
        start: drag.start,
        length: nextLength,
        mergeKey: `mobile-trim-${region.id}`,
      })
    } else {
      const rightEdge = drag.start + drag.length
      const nextStart = Math.min(rightEdge - MIN_LENGTH_BEATS, Math.max(0, snapBeat(drag.start + delta)))
      if (nextStart === region.start) return
      dispatch({
        type: "RESIZE_REGION",
        trackId: track.id,
        regionId: region.id,
        start: nextStart,
        length: rightEdge - nextStart,
        mergeKey: `mobile-trim-${region.id}`,
      })
    }
  }

  const endTrim = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = trimDrag.current
    if (!drag) return
    trimDrag.current = null
    releasePointer(event.currentTarget, drag.pointerId)
    if (drag.moved) dispatch({ type: "END_MERGE" })
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      actions.selectRegion(track.id, region.id)
      return
    }
    if ((event.key === "ArrowUp" || event.key === "ArrowDown") && event.altKey) {
      event.preventDefault()
      const targetRow = clamp(rowIndex + (event.key === "ArrowUp" ? -1 : 1), 0, doc.tracks.length - 1)
      const target = doc.tracks[targetRow]
      if (target && target.id !== track.id) {
        dispatch({
          type: "MOVE_REGION_TO_TRACK",
          fromTrackId: track.id,
          toTrackId: target.id,
          regionId: region.id,
          start: region.start,
        })
        actions.selectRegion(target.id, region.id)
      }
      return
    }
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault()
      const direction = event.key === "ArrowRight" ? 1 : -1
      if (event.shiftKey) {
        const nextLength = Math.max(MIN_LENGTH_BEATS, region.length + direction * 0.25)
        dispatch({ type: "RESIZE_REGION", trackId: track.id, regionId: region.id, start: region.start, length: nextLength })
      } else {
        dispatch({
          type: "MOVE_REGION",
          trackId: track.id,
          regionId: region.id,
          start: Math.max(0, region.start + direction * 0.25),
        })
      }
    }
  }

  return (
    <div
      role="button"
      tabIndex={0}
      data-clip-id={region.id}
      data-track-id={track.id}
      aria-label={`${title} clip`}
      aria-pressed={selected}
      title={`${title} — hold and drag to move to another track`}
      onPointerDown={onMovePointerDown}
      onPointerMove={onMovePointerMove}
      onPointerUp={endMoveDrag}
      onPointerCancel={endMoveDrag}
      onClick={(event) => event.stopPropagation()}
      onKeyDown={onKeyDown}
      className={cn(
        "absolute touch-none rounded-[5px] outline-none select-none focus-visible:ring-2 focus-visible:ring-white/80",
        selected ? "z-[12]" : linked ? "z-[11]" : "z-[2]",
      )}
      style={{ left, top: CLIP_INSET, width, height: CLIP_HEIGHT, cursor: "grab" }}
    >
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-[5px]"
        style={{ backgroundColor: withAlpha(color, selected ? 0.62 : 0.5) }}
      >
        {highlighted ? (
          <span className={cn("absolute inset-0 rounded-[5px]", selected ? "bg-black/35" : "bg-white/20")} />
        ) : null}
        <MobileWaveform peaks={asset?.peaks} width={width} height={CLIP_HEIGHT} color={color} />
      </div>

      {highlighted ? (
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-0 rounded-[5px]",
            selected ? "shadow-[inset_0_0_0_2.5px_#fff]" : "shadow-[inset_0_0_0_2px_rgba(255,255,255,0.7)]",
          )}
        />
      ) : null}

      {selected && trimActive ? (
        <>
          <button
            type="button"
            aria-label={`Trim ${title} start`}
            onPointerDown={beginTrim("start")}
            onPointerMove={moveTrim}
            onPointerUp={endTrim}
            onPointerCancel={endTrim}
            onClick={(event) => event.stopPropagation()}
            className="absolute top-1/2 left-0 size-[20.5px] -translate-x-1/2 -translate-y-1/2 touch-none rounded-full bg-white shadow-[0_0_0_6px_rgba(255,255,255,0.22)] outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
            style={{ cursor: "ew-resize" }}
          />
          <button
            type="button"
            aria-label={`Trim ${title} end`}
            onPointerDown={beginTrim("end")}
            onPointerMove={moveTrim}
            onPointerUp={endTrim}
            onPointerCancel={endTrim}
            onClick={(event) => event.stopPropagation()}
            className="absolute top-1/2 left-full size-[20.5px] -translate-x-1/2 -translate-y-1/2 touch-none rounded-full bg-white shadow-[0_0_0_6px_rgba(255,255,255,0.22)] outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
            style={{ cursor: "ew-resize" }}
          />
        </>
      ) : null}
    </div>
  )
})
