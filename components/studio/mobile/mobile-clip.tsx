"use client"

import { memo, useRef, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react"
import { cn } from "@/lib/utils"
import { useStudio } from "../studio-context"
import { BEATS_PER_BAR, type Region, type Track } from "../studio-state"
import { CLIP_HEIGHT, CLIP_INSET, LANE_LEFT, withAlpha } from "./geometry"
import { MobileWaveform } from "./mobile-waveform"

const MIN_LENGTH_BEATS = 1 / BEATS_PER_BAR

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

interface DragState {
  pointerId: number
  startX: number
  start: number
  length: number
  moved: boolean
}

export const MobileClip = memo(function MobileClip({
  track,
  region,
  color,
  pxPerBeat,
  selected,
  linked,
}: {
  track: Track
  region: Region
  color: string
  pxPerBeat: number
  selected: boolean
  linked: boolean
}) {
  const { doc, dispatch, actions, getAudio } = useStudio()
  const moveDrag = useRef<DragState | null>(null)
  const trimDrag = useRef<(DragState & { side: "start" | "end" }) | null>(null)

  const width = Math.max(8, region.length * pxPerBeat)
  const left = LANE_LEFT + region.start * pxPerBeat
  const asset = region.bufferId ? getAudio().assets.get(region.bufferId) : undefined
  const highlighted = selected || linked
  const title = region.name || track.name || "Clip"

  const snapBeat = (beats: number) => (doc.snap ? Math.round(beats * 4) / 4 : beats)

  const onMovePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return
    event.stopPropagation()
    actions.selectRegion(track.id, region.id)
    capturePointer(event.currentTarget, event.pointerId)
    moveDrag.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      start: region.start,
      length: region.length,
      moved: false,
    }
  }

  const onMovePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = moveDrag.current
    if (!drag) return
    const delta = event.clientX - drag.startX
    if (!drag.moved && Math.abs(delta) < 4) return
    drag.moved = true
    const nextStart = Math.max(0, snapBeat(drag.start + delta / pxPerBeat))
    if (nextStart === region.start) return
    dispatch({
      type: "MOVE_REGION",
      trackId: track.id,
      regionId: region.id,
      start: nextStart,
      mergeKey: `mobile-move-${region.id}`,
    })
  }

  const endMoveDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = moveDrag.current
    if (!drag) return
    moveDrag.current = null
    releasePointer(event.currentTarget, drag.pointerId)
    if (drag.moved) dispatch({ type: "END_MERGE" })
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
      aria-label={`${title} clip`}
      aria-pressed={selected}
      title={title}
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
        style={{ backgroundColor: withAlpha(color, 0.5) }}
      >
        {highlighted ? <span className="absolute inset-0 rounded-[5px] bg-white/60" /> : null}
        <MobileWaveform peaks={asset?.peaks} width={width} height={CLIP_HEIGHT} color={color} />
      </div>

      {highlighted ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[5px] shadow-[inset_0_0_0_3px_#fff]"
        />
      ) : null}

      {selected ? (
        <>
          <button
            type="button"
            aria-label={`Trim ${title} start`}
            onPointerDown={beginTrim("start")}
            onPointerMove={moveTrim}
            onPointerUp={endTrim}
            onPointerCancel={endTrim}
            onClick={(event) => event.stopPropagation()}
            className="absolute top-1/2 left-0 size-[20.5px] -translate-x-1/2 -translate-y-1/2 touch-none rounded-full bg-white outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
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
            className="absolute top-1/2 left-full size-[20.5px] -translate-x-1/2 -translate-y-1/2 touch-none rounded-full bg-white outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
            style={{ cursor: "ew-resize" }}
          />
        </>
      ) : null}
    </div>
  )
})
