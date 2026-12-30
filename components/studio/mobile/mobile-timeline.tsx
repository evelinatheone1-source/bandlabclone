"use client"

import {
  Fragment,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react"
import { cn } from "@/lib/utils"
import { useStudio } from "../studio-context"
import { BEATS_PER_BAR, clamp, formatBarsBeats, formatTime, mobilePxPerBeat, TRACK_COLORS } from "../studio-state"
import { LiveRecordingWaveform } from "../live-recording-waveform"
import {
  MobileIconAutomation,
  MobileIconMagnet,
  MobileIconNotePlus,
  MobileIconPlus,
  MobileIconTrackMic,
} from "../mobile-icons"
import { MobileClip } from "./mobile-clip"
import { PLAYHEAD_ANCHOR_X, ROW_HEIGHT, RULER_BAND, SPARE_ROWS } from "./geometry"

interface View {
  left: number
  top: number
  width: number
}

export function MobileTimeline({
  onAddTrack,
  onOpenSheet,
  onOpenFx,
}: {
  onAddTrack: () => void
  onOpenSheet: (tab: "effects" | "autopitch" | "editor") => void
  onOpenFx: () => void
}) {
  const {
    doc,
    ui,
    dispatch,
    actions,
    mobilePlayheadElRef,
    mobileTimeDisplayElRef,
    mobileTimeTenthsElRef,
    mobilePlayheadSyncRef,
    playheadBeatsRef,
    updateUi,
  } = useStudio()

  const scrollerRef = useRef<HTMLDivElement | null>(null)
  const worldRef = useRef<HTMLDivElement | null>(null)
  const viewportRef = useRef<HTMLDivElement | null>(null)
  const frameRef = useRef(0)
  const scrubPointerRef = useRef<number | null>(null)
  const playOriginBeatRef = useRef(0)
  const [dropRow, setDropRow] = useState<number | null>(null)

  const pxPerBeat = mobilePxPerBeat(doc.pxPerBeat)
  const barWidth = BEATS_PER_BAR * pxPerBeat

  const initialLeft = Math.max(0, doc.playhead * pxPerBeat)
  const [view, setView] = useState<View>({ left: initialLeft, top: 0, width: 402 })

  const rowsHeight = doc.tracks.length * ROW_HEIGHT
  const totalBeats = useMemo(() => {
    let beats = doc.projectBars * BEATS_PER_BAR
    for (const track of doc.tracks) {
      for (const region of track.regions) beats = Math.max(beats, region.start + region.length + 8)
    }
    return beats
  }, [doc.projectBars, doc.tracks])
  // Beat 0 sits at the playhead anchor, so the scroller's scrollLeft IS the playhead in pixels.
  const contentWidth = view.width + totalBeats * pxPerBeat
  const contentHeight = RULER_BAND + rowsHeight + SPARE_ROWS * ROW_HEIGHT

  const uiPlayingRef = useRef(ui.playing)
  uiPlayingRef.current = ui.playing
  const pxPerBeatRef = useRef(pxPerBeat)
  pxPerBeatRef.current = pxPerBeat
  const totalBeatsRef = useRef(totalBeats)
  totalBeatsRef.current = totalBeats
  const snapRef = useRef(doc.snap)
  snapRef.current = doc.snap
  const trackCountRef = useRef(doc.tracks.length)
  trackCountRef.current = doc.tracks.length

  const syncView = useCallback(() => {
    const el = scrollerRef.current
    if (!el) return
    setView((previous) => {
      if (previous.left === el.scrollLeft && previous.top === el.scrollTop && previous.width === el.clientWidth) {
        return previous
      }
      return { left: el.scrollLeft, top: el.scrollTop, width: el.clientWidth }
    })
  }, [])

  // While paused, the scroll position is the playhead: swiping the timeline back rewinds the music.
  const onScroll = useCallback(() => {
    if (frameRef.current) return
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = 0
      syncView()
      if (uiPlayingRef.current) return
      const el = scrollerRef.current
      if (!el) return
      actions.seek(clamp(el.scrollLeft / pxPerBeatRef.current, 0, totalBeatsRef.current))
    })
  }, [actions, syncView])

  // The studio's paint() calls this on every playback tick; the world slides under the fixed playhead.
  const syncFollower = useCallback((beats: number, currentPxPerBeat: number) => {
    const world = worldRef.current
    if (!world || !uiPlayingRef.current) return
    const shift = (beats - playOriginBeatRef.current) * currentPxPerBeat
    world.style.transform = `translate3d(${-shift}px, 0, 0)`
  }, [])

  useEffect(() => {
    mobilePlayheadSyncRef.current = syncFollower
    return () => {
      if (mobilePlayheadSyncRef.current === syncFollower) mobilePlayheadSyncRef.current = null
    }
  }, [mobilePlayheadSyncRef, syncFollower])

  // Lock the scroller while the transport runs, then hand the final position back to native scroll on pause.
  useLayoutEffect(() => {
    const el = scrollerRef.current
    const world = worldRef.current
    if (!el || !world) return
    if (ui.playing) {
      playOriginBeatRef.current = el.scrollLeft / pxPerBeatRef.current
      world.style.transform = "translate3d(0px, 0, 0)"
      el.style.overflow = "hidden"
    } else {
      el.style.overflow = ""
      world.style.transform = "translate3d(0px, 0, 0)"
      const target = clamp(doc.playhead * pxPerBeatRef.current, 0, Math.max(0, el.scrollWidth - el.clientWidth))
      if (Math.abs(el.scrollLeft - target) > 0.5) el.scrollLeft = target
    }
    // Only the transport state should lock or unlock the scroller.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ui.playing])

  // While paused, the scroller follows explicit seeks (jump to start, undo, keyboard nudge, zoom).
  useEffect(() => {
    if (ui.playing) return
    const el = scrollerRef.current
    if (!el) return
    const target = clamp(doc.playhead * pxPerBeat, 0, Math.max(0, el.scrollWidth - el.clientWidth))
    if (Math.abs(el.scrollLeft - target) > 1) el.scrollLeft = target
  }, [doc.playhead, pxPerBeat, ui.playing])

  useLayoutEffect(() => {
    syncView()
    const el = scrollerRef.current
    if (!el) return
    if (el.scrollLeft === 0 && initialLeft > 0) el.scrollLeft = Math.min(initialLeft, Math.max(0, el.scrollWidth - el.clientWidth))
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => syncView())
    observer?.observe(el)
    window.addEventListener("resize", syncView)
    return () => {
      observer?.disconnect()
      window.removeEventListener("resize", syncView)
      if (frameRef.current) cancelAnimationFrame(frameRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [syncView])

  const visibleBars = useMemo(() => {
    const list: number[] = []
    if (ui.playing) {
      for (let bar = 0; bar < doc.projectBars; bar++) list.push(bar)
      return list
    }
    const first = Math.max(0, Math.floor((view.left - PLAYHEAD_ANCHOR_X) / barWidth) - 1)
    const last = Math.min(doc.projectBars - 1, Math.ceil((view.left + view.width - PLAYHEAD_ANCHOR_X) / barWidth) + 1)
    for (let bar = first; bar <= last; bar++) list.push(bar)
    return list
  }, [barWidth, doc.projectBars, ui.playing, view.left, view.width])

  const selection = useMemo(() => {
    if (!ui.selectedRegionId) return null
    for (let row = 0; row < doc.tracks.length; row++) {
      const region = doc.tracks[row].regions.find((candidate) => candidate.id === ui.selectedRegionId)
      if (!region) continue
      // A linked group shades the column of the linked take, like the phone capture.
      let range = region
      for (const track of doc.tracks) {
        const partner = track.regions.find((candidate) => candidate.linkedTo === region.id)
        if (partner) {
          range = partner
          break
        }
      }
      return { region, row, range }
    }
    return null
  }, [doc.tracks, ui.selectedRegionId])

  const seekToClientX = useCallback(
    (clientX: number, snap: boolean) => {
      const viewport = viewportRef.current
      if (!viewport) return
      const bounds = viewport.getBoundingClientRect()
      const ppb = pxPerBeatRef.current
      const raw = playheadBeatsRef.current + (clientX - bounds.left - PLAYHEAD_ANCHOR_X) / ppb
      const beat = clamp(snap ? Math.round(raw * 4) / 4 : raw, 0, totalBeatsRef.current)
      actions.seek(beat)
      if (!uiPlayingRef.current) {
        const el = scrollerRef.current
        if (el) el.scrollLeft = beat * ppb
      }
    },
    [actions, playheadBeatsRef],
  )

  const onRulerPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return
    event.preventDefault()
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // Synthetic pointers cannot be captured; moves still bubble to the ruler.
    }
    scrubPointerRef.current = event.pointerId
    seekToClientX(event.clientX, snapRef.current)
  }

  const onRulerPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (scrubPointerRef.current !== event.pointerId) return
    seekToClientX(event.clientX, snapRef.current)
  }

  const onRulerPointerEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (scrubPointerRef.current !== event.pointerId) return
    scrubPointerRef.current = null
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId)
      }
    } catch {
      // ignore
    }
  }

  // Maps a pointer's screen Y to the track row it is hovering, used while dragging clips between tracks.
  const trackAtClientY = useCallback((clientY: number) => {
    const el = scrollerRef.current
    if (!el) return 0
    const bounds = el.getBoundingClientRect()
    const contentY = clientY - bounds.top + el.scrollTop
    const row = Math.floor((contentY - RULER_BAND) / ROW_HEIGHT)
    return clamp(row, 0, Math.max(0, trackCountRef.current - 1))
  }, [])

  const onHoverRow = useCallback((row: number | null) => setDropRow(row), [])

  const playheadPx = doc.playhead * pxPerBeat
  const maxVisibleRight = view.left + view.width
  const timeText = formatTime((doc.playhead * 60) / doc.bpm)
  const timeMain = ui.timeMode === "time" ? timeText.slice(0, -2) : formatBarsBeats(doc.playhead)
  const timeTenths = ui.timeMode === "time" ? timeText.slice(-2) : ""

  return (
    <div ref={viewportRef} className="relative min-h-0 flex-1 overflow-hidden">
      <div
        ref={scrollerRef}
        onScroll={onScroll}
        data-mobile-timeline=""
        data-playing={ui.playing ? "true" : undefined}
        className="absolute inset-0 touch-pan-x touch-pan-y overflow-auto overscroll-contain [-ms-overflow-style:none] [overflow-anchor:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <div className="relative" style={{ width: contentWidth, height: contentHeight }}>
          <div ref={worldRef} className="absolute inset-0 isolate">
            {/* Ruler: bar ticks, numbers and beat ticks scroll with the lanes. */}
            {visibleBars.map((bar) => {
              const x = PLAYHEAD_ANCHOR_X + bar * barWidth
              return (
                <Fragment key={bar}>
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
                </Fragment>
              )
            })}

            <div
              role="slider"
              aria-label="Playhead position"
              aria-valuemin={0}
              aria-valuemax={doc.projectBars * BEATS_PER_BAR}
              aria-valuenow={Math.round(doc.playhead * 100) / 100}
              tabIndex={-1}
              onPointerDown={onRulerPointerDown}
              onPointerMove={onRulerPointerMove}
              onPointerUp={onRulerPointerEnd}
              onPointerCancel={onRulerPointerEnd}
              className="absolute top-0 z-[6] h-[24px] touch-none"
              style={{ left: PLAYHEAD_ANCHOR_X, width: totalBeats * pxPerBeat }}
            />

            {/* Tracks */}
            {doc.tracks.map((track, row) => {
              const color = track.color ?? TRACK_COLORS[row % TRACK_COLORS.length]
              const isSelectedTrack = track.id === doc.selectedTrackId
              const isDropTarget = dropRow === row
              return (
                <div
                  key={track.id}
                  data-track-row={track.id}
                  className="absolute left-0 right-0"
                  style={{ top: RULER_BAND + row * ROW_HEIGHT, height: ROW_HEIGHT }}
                >
                  {isSelectedTrack ? (
                    <span aria-hidden="true" className="absolute inset-0" style={{ backgroundColor: `rgba(${hexToRgb(color)}, 0.2)` }} />
                  ) : null}

                  {isDropTarget ? (
                    <span
                      aria-hidden="true"
                      data-drop-target=""
                      className="pointer-events-none absolute inset-x-0 top-[1px] bottom-[1px] z-[15] rounded-[6px] border-2 border-white/85 bg-white/[0.08]"
                    />
                  ) : null}

                  <div
                    aria-hidden="true"
                    onClick={(event) => {
                      seekToClientX(event.clientX, doc.snap)
                      actions.selectRegion(track.id, null)
                    }}
                    className="absolute top-0 right-0 bottom-0 cursor-default"
                    style={{ left: PLAYHEAD_ANCHOR_X }}
                  />

                  {track.id === doc.selectedTrackId || ui.recordingTrackId === track.id ? (
                    <div className="pointer-events-none absolute top-[2px] right-0 bottom-[2px]" style={{ left: PLAYHEAD_ANCHOR_X }}>
                      <LiveRecordingWaveform
                        trackId={track.id}
                        recording={ui.recording}
                        recordingTrackId={ui.recordingTrackId}
                        startPx={(ui.recordingStartBeat ?? 0) * pxPerBeat}
                        color={color}
                      />
                    </div>
                  ) : null}

                  {track.regions.map((region) => {
                    const selected = ui.selectedRegionId === region.id
                    const linked = Boolean(region.linkedTo && region.linkedTo === ui.selectedRegionId)
                    // Off-screen clips stay mounted only when they are part of the selection.
                    if (!ui.playing && !selected && !linked) {
                      const start = PLAYHEAD_ANCHOR_X + region.start * pxPerBeat
                      const end = start + region.length * pxPerBeat
                      if (end < view.left - 160 || start > maxVisibleRight + 160) return null
                    }
                    return (
                      <MobileClip
                        key={region.id}
                        track={track}
                        region={region}
                        color={color}
                        pxPerBeat={pxPerBeat}
                        selected={selected}
                        linked={linked}
                        rowIndex={row}
                        trackAtClientY={trackAtClientY}
                        onHoverRow={onHoverRow}
                      />
                    )
                  })}
                </div>
              )
            })}

            {/* Column spanned by the selected clip, shaded behind the clips. */}
            {selection ? (
              <span
                aria-hidden="true"
                data-band=""
                className="absolute z-[5] bg-white/[0.1]"
                style={{
                  left: PLAYHEAD_ANCHOR_X + selection.range.start * pxPerBeat,
                  width: selection.range.length * pxPerBeat,
                  top: RULER_BAND,
                  bottom: 0,
                }}
              />
            ) : null}
          </div>
        </div>
      </div>

      {/* The playhead is pinned to its anchor; during playback the timeline slides underneath it. */}
      <div
        ref={mobilePlayheadElRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 bottom-0 z-20 w-0"
        style={{ left: PLAYHEAD_ANCHOR_X }}
      >
        <span className="absolute top-[17.9px] left-0 size-[6.8px] -translate-x-1/2 rounded-full bg-white" />
        <span className="absolute top-[21px] bottom-0 left-0 w-px -translate-x-1/2 bg-white" />
      </div>

      {/* Fixed chrome over the scroller: timecode, automation, snap and the track rail. */}
      <span aria-hidden="true" className="absolute top-0 left-0 z-30 h-6 w-14 bg-ink" />
      <button
        type="button"
        aria-label="Switch between time and bars"
        title="Time display"
        onClick={() => updateUi({ timeMode: ui.timeMode === "time" ? "beats" : "time" })}
        className="absolute top-0 left-0 z-40 flex h-6 w-[56px] items-center pl-[6.7px] text-left text-[12px] leading-none font-medium tracking-[0.01em] text-fg tabular-nums"
      >
        <span ref={mobileTimeDisplayElRef} suppressHydrationWarning>
          {timeMain}
        </span>
        <span ref={mobileTimeTenthsElRef} className="text-white/50" suppressHydrationWarning>
          {timeTenths}
        </span>
      </button>

      <button
        type="button"
        aria-label="Show or hide automation"
        title="Automation"
        aria-pressed={ui.automationVisible}
        onClick={() => updateUi({ automationVisible: !ui.automationVisible })}
        className={cn(
          "absolute top-[1.7px] left-[60px] z-40 flex h-[19.6px] w-[32.6px] items-center justify-center rounded-full active:bg-white/30",
          ui.automationVisible ? "bg-white/30 text-fg" : "bg-[#343434] text-fg",
        )}
      >
        <MobileIconAutomation size={13} />
      </button>

      <button
        type="button"
        aria-label="Snap to grid"
        title="Snap to grid"
        aria-pressed={doc.snap}
        onClick={() => dispatch({ type: "TOGGLE_SNAP" })}
        className={cn(
          "absolute top-[2.3px] right-[4.3px] z-40 flex h-[19px] w-[31.7px] items-center justify-center rounded-full bg-panel-2 active:bg-white/20",
          doc.snap ? "text-fg" : "text-fg-3",
        )}
      >
        <MobileIconMagnet size={14.7} />
      </button>

      {/* Track rail */}
      <div className="pointer-events-none absolute top-0 bottom-0 left-0 z-30 w-14 overflow-hidden">
        <div
          className="absolute inset-x-0 top-0"
          style={{ transform: `translate3d(0, ${RULER_BAND - view.top}px, 0)` }}
        >
          {doc.tracks.map((track, row) => {
            const color = track.color ?? TRACK_COLORS[row % TRACK_COLORS.length]
            const isSelectedTrack = track.id === doc.selectedTrackId
            const title = track.name || (track.kind === "voice" ? "Voice/Audio" : `Track ${row + 1}`)
            const presetId = track.fxPresetId
            const hasPreset =
              Boolean(presetId) && (doc.fx?.presets.some((preset) => preset.id === presetId) ?? false)
            const hasFx = hasPreset || track.reverb > 0 || track.autopitch.enabled
            return (
              <div
                key={track.id}
                className="pointer-events-auto relative w-14"
                style={{
                  height: ROW_HEIGHT,
                  backgroundColor: isSelectedTrack ? `rgba(${hexToRgb(color)}, 0.2)` : "#010101",
                }}
              >
                <button
                  type="button"
                  aria-label={`Select ${title}`}
                  aria-pressed={isSelectedTrack}
                  onClick={() => actions.selectTrack(track.id)}
                  className="absolute top-[13.6px] left-[5.8px] flex size-11 items-center justify-center rounded-full active:bg-white/10"
                  style={{ color }}
                >
                  <MobileIconTrackMic size={22} />
                </button>
                {hasFx ? (
                  <button
                    type="button"
                    aria-label={`${title} effects`}
                    title={`${title} FX`}
                    onClick={() => {
                      actions.selectTrack(track.id)
                      onOpenFx()
                    }}
                    className="absolute top-[53px] left-[8px] flex h-[15.7px] w-[19.7px] items-center justify-center rounded-full text-[10px] leading-none font-bold text-ink italic"
                    style={{ backgroundColor: `rgba(${hexToRgb(color)}, 0.6)` }}
                  >
                    FX
                  </button>
                ) : null}
              </div>
            )
          })}
          <button
            type="button"
            aria-label="Add track"
            title="Add track"
            onClick={onAddTrack}
            className="pointer-events-auto absolute left-[4px] flex size-12 items-center justify-center rounded-[10px] bg-panel-2 text-fg active:bg-white/20"
            style={{ top: rowsHeight + 4 }}
          >
            <MobileIconPlus size={19} />
          </button>
        </div>
      </div>

      {ui.automationVisible ? (
        <div className="pointer-events-none absolute inset-x-0 top-0 bottom-0 z-[25]" data-automation="">
          {doc.tracks.map((track, row) => {
            const color = track.color ?? TRACK_COLORS[row % TRACK_COLORS.length]
            const top = RULER_BAND + row * ROW_HEIGHT + ROW_HEIGHT - 8 - view.top
            if (top < 0 || top > 560) return null
            return (
              <span
                key={track.id}
                aria-hidden="true"
                className="absolute right-0 h-px"
                style={{ top, left: PLAYHEAD_ANCHOR_X, backgroundColor: color, opacity: 0.75 }}
              />
            )
          })}
        </div>
      ) : null}

      <button
        type="button"
        aria-label="Add track"
        title="Add track"
        onClick={onAddTrack}
        className="absolute right-[16px] bottom-[16px] z-40 flex size-12 items-center justify-center rounded-full bg-panel-2 text-fg active:bg-white/20"
      >
        <MobileIconNotePlus size={21} />
      </button>
    </div>
  )
}

function hexToRgb(hex: string): string {
  const value = hex.replace("#", "")
  const full = value.length === 3 ? value.split("").map((c) => c + c).join("") : value
  return [0, 2, 4].map((offset) => parseInt(full.slice(offset, offset + 2), 16)).join(", ")
}
