"use client"

import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react"
import { useStudio } from "../studio-context"
import { BEATS_PER_BAR, clamp, formatDb, type Region } from "../studio-state"
import { CLIP_HEIGHT, CLIP_INSET, PLAYHEAD_ANCHOR_X, ROW_HEIGHT, RULER_BAND } from "./geometry"
import {
  ClipIconAi,
  ClipIconChevronRight,
  ClipIconChevronUp,
  ClipIconCopy,
  ClipIconCrown,
  ClipIconDenoise,
  ClipIconFade,
  ClipIconGain,
  ClipIconLoop,
  ClipIconMore,
  ClipIconNormalize,
  ClipIconPaste,
  ClipIconReverse,
  ClipIconShift,
  ClipIconTimestretch,
  ClipIconTranspose,
  ClipIconTrash,
  ClipIconTrim,
} from "./clip-action-icons"

export type ClipboardRegion = Omit<Region, "id" | "linkedTo">

type ToolId = "shift" | "gain" | "transpose" | "timestretch" | "fade"

const BAR_PILL_WIDTH = 276
const BAR_BUTTON = 44
const BAR_GAP = 6
const BAR_WIDTH = BAR_PILL_WIDTH + BAR_GAP + BAR_BUTTON
const EDGE_PAD = 8
const MENU_WIDTH = 168

const TOOL_TITLES: Record<ToolId, string> = {
  shift: "Shift",
  gain: "Gain",
  transpose: "Transpose",
  timestretch: "Timestretch",
  fade: "Fade",
}

function stopPointer(event: ReactPointerEvent) {
  event.stopPropagation()
}

export function MobileClipActions({
  region,
  trackId,
  row,
  pxPerBeat,
  view,
  clipboard,
  onCopy,
  onPaste,
  onOpenAi,
  trimActive,
  onToggleTrim,
}: {
  region: Region
  trackId: string
  row: number
  pxPerBeat: number
  view: { left: number; top: number; width: number }
  clipboard: ClipboardRegion | null
  onCopy: (region: ClipboardRegion) => void
  onPaste: (clipboard: ClipboardRegion, trackId: string) => void
  onOpenAi: () => void
  trimActive: boolean
  onToggleTrim: () => void
}) {
  const { doc, ui, dispatch, updateUi, getAudio, showNotice } = useStudio()
  const [menuOpen, setMenuOpen] = useState(false)
  const [tool, setTool] = useState<ToolId | null>(null)
  const [shiftBase, setShiftBase] = useState<{ regionId: string; start: number } | null>(null)
  const [stretchBase, setStretchBase] = useState<{ regionId: string; length: number } | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)

  const hidden = ui.playing || ui.recording

  useEffect(() => {
    setMenuOpen(false)
    setTool(null)
    setShiftBase(null)
    setStretchBase(null)
  }, [region.id])

  useEffect(() => {
    if (hidden) {
      setMenuOpen(false)
      setTool(null)
    }
  }, [hidden])

  useEffect(() => {
    if (!menuOpen) return
    const frame = requestAnimationFrame(() => {
      menuRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus()
    })
    return () => cancelAnimationFrame(frame)
  }, [menuOpen])

  const closeAll = useCallback(() => {
    setMenuOpen(false)
    setTool(null)
  }, [])

  useEffect(() => {
    if (!menuOpen && !tool) return
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") closeAll()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [menuOpen, tool, closeAll])

  const clipLeft = PLAYHEAD_ANCHOR_X + region.start * pxPerBeat - view.left
  const clipRight = clipLeft + region.length * pxPerBeat
  const barTop = RULER_BAND + row * ROW_HEIGHT + CLIP_INSET + CLIP_HEIGHT + 9 - view.top
  const visibleLeft = clamp(clipLeft, EDGE_PAD, Math.max(EDGE_PAD, view.width - EDGE_PAD))
  const visibleRight = clamp(clipRight, EDGE_PAD, Math.max(EDGE_PAD, view.width - EDGE_PAD))
  const barLeft = clamp(
    (visibleLeft + visibleRight) / 2 - BAR_WIDTH / 2,
    EDGE_PAD,
    Math.max(EDGE_PAD, view.width - BAR_WIDTH - EDGE_PAD),
  )
  const barRight = barLeft + BAR_WIDTH

  const patchRegion = useCallback(
    (patch: Partial<Omit<Region, "id">>, mergeKey?: string) => {
      dispatch({ type: "UPDATE_REGION", trackId, regionId: region.id, patch, mergeKey })
    },
    [dispatch, region.id, trackId],
  )

  const handleDelete = () => {
    dispatch({ type: "DELETE_REGION", trackId, regionId: region.id })
    updateUi({ selectedRegionId: null })
    showNotice("Clip deleted")
  }

  const handleCopy = () => {
    const { id: _id, linkedTo: _linkedTo, ...rest } = region
    onCopy(rest)
    showNotice("Clip copied")
  }

  const handlePaste = () => {
    if (!clipboard) {
      showNotice("Nothing copied yet")
      return
    }
    onPaste(clipboard, trackId)
  }

  const handleLoop = () => {
    const next = !region.loop
    patchRegion({ loop: next })
    showNotice(next ? "Loop on" : "Loop off")
  }

  const handleNormalize = () => {
    const asset = region.bufferId ? getAudio().assets.get(region.bufferId) : undefined
    if (!asset) {
      showNotice("Normalize needs an audio clip")
      setMenuOpen(false)
      return
    }
    let peak = 0
    for (let channel = 0; channel < asset.buffer.numberOfChannels; channel++) {
      const data = asset.buffer.getChannelData(channel)
      for (let i = 0; i < data.length; i += 4) {
        const value = Math.abs(data[i])
        if (value > peak) peak = value
      }
    }
    if (peak <= 0.0001) {
      showNotice("This clip is silent")
      setMenuOpen(false)
      return
    }
    const gainDb = Math.round(clamp(-20 * Math.log10(peak), -24, 24) * 10) / 10
    patchRegion({ gainDb })
    setMenuOpen(false)
    showNotice("Normalized")
  }

  const handleDenoise = () => {
    const next = !region.denoise
    patchRegion({ denoise: next })
    setMenuOpen(false)
    showNotice(next ? "Denoise on" : "Denoise off")
  }

  const handleReverse = () => {
    const next = !region.reversed
    patchRegion({ reversed: next })
    setMenuOpen(false)
    showNotice(next ? "Clip reversed" : "Reverse off")
  }

  const openTool = (id: ToolId) => {
    setMenuOpen(false)
    if (id === "shift") setShiftBase({ regionId: region.id, start: region.start })
    if (id === "timestretch") setStretchBase({ regionId: region.id, length: region.length })
    setTool(id)
  }

  const finishTool = () => {
    dispatch({ type: "END_MERGE" })
    setTool(null)
  }

  const resetTool = () => {
    if (!tool) return
    if (tool === "shift" && shiftBase) {
      dispatch({
        type: "MOVE_REGION",
        trackId,
        regionId: region.id,
        start: shiftBase.start,
        mergeKey: `clip-shift-${region.id}`,
      })
      return
    }
    if (tool === "gain") return patchRegion({ gainDb: 0 }, `clip-gain-${region.id}`)
    if (tool === "transpose") return patchRegion({ transposeSemitones: 0 }, `clip-transpose-${region.id}`)
    if (tool === "timestretch") {
      if (stretchBase) {
        dispatch({ type: "UPDATE_REGION", trackId, regionId: region.id, patch: { stretch: 1 }, mergeKey: `clip-stretch-${region.id}` })
        dispatch({
          type: "RESIZE_REGION",
          trackId,
          regionId: region.id,
          start: region.start,
          length: stretchBase.length,
          mergeKey: `clip-stretch-${region.id}`,
        })
      }
      return
    }
    patchRegion({ fadeInMs: 0, fadeOutMs: 0 }, `clip-fade-${region.id}`)
  }

  const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [])
    if (items.length === 0) return
    const current = items.indexOf(document.activeElement as HTMLButtonElement)
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault()
      const step = event.key === "ArrowDown" ? 1 : -1
      items[(current + step + items.length) % items.length]?.focus()
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault()
      items[event.key === "Home" ? 0 : items.length - 1]?.focus()
    }
  }

  const shiftMs =
    shiftBase && shiftBase.regionId === region.id
      ? clamp(Math.round((((region.start - shiftBase.start) * 60) / doc.bpm) * 1000 / 10) * 10, -300, 300)
      : 0
  const gainDb = region.gainDb ?? 0
  const transpose = region.transposeSemitones ?? 0
  const stretch = region.stretch ?? 1
  const fadeIn = region.fadeInMs ?? 0
  const fadeOut = region.fadeOutMs ?? 0

  const toolBody = useMemo(() => {
    if (!tool) return null
    if (tool === "shift") {
      return (
        <>
          <output className="mca-sheet-value">{`${shiftMs >= 0 ? "+" : ""}${shiftMs} ms`}</output>
          <input
            type="range"
            className="mca-range"
            aria-label="Shift clip in milliseconds"
            min={-300}
            max={300}
            step={10}
            value={shiftMs}
            onChange={(event) => {
              if (!shiftBase) return
              const ms = Number(event.target.value)
              const deltaBeats = (ms / 1000) * (doc.bpm / 60)
              dispatch({
                type: "MOVE_REGION",
                trackId,
                regionId: region.id,
                start: Math.max(0, shiftBase.start + deltaBeats),
                mergeKey: `clip-shift-${region.id}`,
              })
            }}
          />
          <p className="mca-sheet-hint">Nudges the clip up to 300 ms off the grid without changing its length.</p>
        </>
      )
    }
    if (tool === "gain") {
      return (
        <>
          <output className="mca-sheet-value">{formatDb(gainDb)}</output>
          <input
            type="range"
            className="mca-range"
            aria-label="Clip gain in decibels"
            min={-24}
            max={24}
            step={0.5}
            value={gainDb}
            onChange={(event) => patchRegion({ gainDb: Number(event.target.value) }, `clip-gain-${region.id}`)}
          />
        </>
      )
    }
    if (tool === "transpose") {
      return (
        <>
          <output className="mca-sheet-value">{`${transpose >= 0 ? "+" : ""}${transpose} st`}</output>
          <input
            type="range"
            className="mca-range"
            aria-label="Transpose in semitones"
            min={-12}
            max={12}
            step={1}
            value={transpose}
            onChange={(event) =>
              patchRegion({ transposeSemitones: Number(event.target.value) }, `clip-transpose-${region.id}`)
            }
          />
        </>
      )
    }
    if (tool === "timestretch") {
      return (
        <>
          <output className="mca-sheet-value">{`${Math.round(stretch * 100)}%`}</output>
          <input
            type="range"
            className="mca-range"
            aria-label="Timestretch speed"
            min={0.5}
            max={2}
            step={0.05}
            value={stretch}
            onChange={(event) => {
              const factor = clamp(Number(event.target.value), 0.5, 2)
              dispatch({
                type: "UPDATE_REGION",
                trackId,
                regionId: region.id,
                patch: { stretch: factor },
                mergeKey: `clip-stretch-${region.id}`,
              })
              const length = stretchBase ? Math.max(BEATS_PER_BAR / 16, stretchBase.length / factor) : region.length
              dispatch({
                type: "RESIZE_REGION",
                trackId,
                regionId: region.id,
                start: region.start,
                length,
                mergeKey: `clip-stretch-${region.id}`,
              })
            }}
          />
        </>
      )
    }
    return (
      <>
        <div className="mca-fade-row">
          <span className="mca-fade-label">Fade in</span>
          <span className="mca-fade-value">{`${fadeIn} ms`}</span>
        </div>
        <input
          type="range"
          className="mca-range"
          aria-label="Fade in milliseconds"
          min={0}
          max={3000}
          step={50}
          value={fadeIn}
          onChange={(event) => patchRegion({ fadeInMs: Number(event.target.value) }, `clip-fade-in-${region.id}`)}
        />
        <div className="mca-fade-row">
          <span className="mca-fade-label">Fade out</span>
          <span className="mca-fade-value">{`${fadeOut} ms`}</span>
        </div>
        <input
          type="range"
          className="mca-range"
          aria-label="Fade out milliseconds"
          min={0}
          max={3000}
          step={50}
          value={fadeOut}
          onChange={(event) => patchRegion({ fadeOutMs: Number(event.target.value) }, `clip-fade-out-${region.id}`)}
        />
      </>
    )
  }, [tool, shiftMs, gainDb, transpose, stretch, fadeIn, fadeOut, shiftBase, stretchBase, doc.bpm, dispatch, patchRegion, region, trackId])

  if (hidden) return null

  return (
    <>
      <div className="mca-layer" aria-hidden={false}>
        {menuOpen ? (
          <div aria-hidden="true" className="mca-dismiss" onPointerDown={() => setMenuOpen(false)} />
        ) : null}

        {menuOpen ? (
          <>
            <div
              className="mca-menu"
              ref={menuRef}
              role="menu"
              aria-label="Clip tools"
              onKeyDown={onMenuKeyDown}
              style={{
                left: clamp(barRight - MENU_WIDTH, EDGE_PAD, Math.max(EDGE_PAD, view.width - MENU_WIDTH - EDGE_PAD)),
                top: barTop + 32,
                width: MENU_WIDTH,
              }}
            >
              <button type="button" role="menuitem" className="mca-item" onClick={() => openTool("shift")}>
                <span className="mca-item-icon">
                  <ClipIconShift size={23} />
                </span>
                <span className="mca-item-label">Shift</span>
                <span className="mca-item-trail">
                  <ClipIconChevronRight size={18} />
                </span>
              </button>
              <button type="button" role="menuitem" className="mca-item" onClick={() => openTool("gain")}>
                <span className="mca-item-icon">
                  <ClipIconGain size={23} />
                </span>
                <span className="mca-item-label">Gain</span>
                <span className="mca-item-trail">
                  <ClipIconChevronRight size={18} />
                </span>
              </button>
              <button type="button" role="menuitem" className="mca-item" onClick={handleNormalize}>
                <span className="mca-item-icon">
                  <ClipIconNormalize size={23} />
                </span>
                <span className="mca-item-label">Normalize</span>
                <span className="mca-item-trail mca-crown">
                  <ClipIconCrown size={18} />
                </span>
              </button>
              <button type="button" role="menuitem" className="mca-item" onClick={() => openTool("transpose")}>
                <span className="mca-item-icon">
                  <ClipIconTranspose size={23} />
                </span>
                <span className="mca-item-label">Transpose</span>
                <span className="mca-item-trail">
                  <ClipIconChevronRight size={18} />
                </span>
              </button>
              <button type="button" role="menuitem" className="mca-item" onClick={() => openTool("timestretch")}>
                <span className="mca-item-icon">
                  <ClipIconTimestretch size={23} />
                </span>
                <span className="mca-item-label">Timestretch</span>
                <span className="mca-item-trail">
                  <ClipIconChevronRight size={18} />
                </span>
              </button>
              <button type="button" role="menuitem" className="mca-item" onClick={() => openTool("fade")}>
                <span className="mca-item-icon">
                  <ClipIconFade size={23} />
                </span>
                <span className="mca-item-label">Fade</span>
                <span className="mca-item-trail">
                  <ClipIconChevronRight size={18} />
                </span>
              </button>
              <div className="mca-divider" role="separator" />
              <button type="button" role="menuitem" className="mca-item" onClick={handleDenoise}>
                <span className="mca-item-icon">
                  <ClipIconDenoise size={23} />
                </span>
                <span className="mca-item-label">Denoise</span>
                <span className="mca-item-trail mca-item-state">{region.denoise ? "On" : ""}</span>
              </button>
              <button type="button" role="menuitem" className="mca-item" onClick={handleReverse}>
                <span className="mca-item-icon">
                  <ClipIconReverse size={23} />
                </span>
                <span className="mca-item-label">Reverse</span>
                <span className="mca-item-trail mca-item-state">{region.reversed ? "On" : ""}</span>
              </button>
            </div>
            <button
              type="button"
              className="mca-more"
              data-open="true"
              aria-label="Close clip tools"
              aria-expanded="true"
              onPointerDown={stopPointer}
              onClick={() => setMenuOpen(false)}
              style={{ left: barRight - BAR_BUTTON, top: barTop }}
            >
              <ClipIconChevronUp size={22} />
            </button>
          </>
        ) : (
          <div className="mca-bar" style={{ left: barLeft, top: barTop, width: BAR_WIDTH }}>
            <div className="mca-pill" role="toolbar" aria-label="Clip actions">
              <button type="button" className="mca-btn" aria-label="Delete clip" title="Delete" onClick={handleDelete}>
                <ClipIconTrash size={22} />
              </button>
              <button type="button" className="mca-btn" aria-label="Copy clip" title="Copy" onClick={handleCopy}>
                <ClipIconCopy size={22} />
              </button>
              <button
                type="button"
                className="mca-btn"
                aria-label="Paste copied clip"
                title="Paste"
                disabled={!clipboard}
                onClick={handlePaste}
              >
                <ClipIconPaste size={22} />
              </button>
              <button
                type="button"
                className="mca-btn"
                data-active={trimActive ? "true" : undefined}
                aria-label="Trim clip"
                aria-pressed={trimActive}
                title="Trim"
                onClick={onToggleTrim}
              >
                <ClipIconTrim size={22} />
              </button>
              <button
                type="button"
                className="mca-btn"
                data-active={region.loop ? "true" : undefined}
                aria-label="Loop clip"
                aria-pressed={Boolean(region.loop)}
                title="Loop"
                onClick={handleLoop}
              >
                <ClipIconLoop size={22} />
              </button>
              <button type="button" className="mca-btn" aria-label="AI tools" title="AI" onClick={onOpenAi}>
                <ClipIconAi size={23} />
              </button>
            </div>
            <button
              type="button"
              className="mca-more"
              data-inline="true"
              aria-label="More clip tools"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              title="More"
              onPointerDown={stopPointer}
              onClick={() => setMenuOpen(true)}
            >
              <ClipIconMore size={23} />
            </button>
          </div>
        )}
      </div>

      {tool ? (
        <div className="mca-sheet-backdrop" role="presentation" onClick={finishTool}>
          <section
            className="mca-sheet"
            role="dialog"
            aria-modal="true"
            aria-label={TOOL_TITLES[tool]}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mca-sheet-head">
              <h2 className="mca-sheet-title">{TOOL_TITLES[tool]}</h2>
              <button type="button" className="mca-sheet-reset" onClick={resetTool}>
                Reset
              </button>
            </div>
            {toolBody}
            <button type="button" className="mca-sheet-done" onClick={finishTool}>
              Done
            </button>
          </section>
        </div>
      ) : null}
    </>
  )
}
