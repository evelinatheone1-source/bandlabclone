"use client"

import { forwardRef, useCallback, useImperativeHandle, useLayoutEffect, useRef } from "react"
import { clamp, TRACK_COLORS, type Track } from "../studio-state"
import { MobileIconPlus, MobileIconTrackMic } from "../mobile-icons"
import type { FxPreset } from "./fx-presets"
import {
  RAIL_COLLAPSED_WIDTH,
  RAIL_COLLAPSE_TRAVEL,
  RAIL_EXPANDED_WIDTH,
  ROW_HEIGHT,
} from "./geometry"

// Expanded header anatomy, measured from the BandLab iOS capture (CSS px).
const NAME_LEFT = 66.7
const NAME_TOP = 15.4
const NAME_MAX_WIDTH = RAIL_EXPANDED_WIDTH - NAME_LEFT - 8
const NAME_SLIDE = 34
/** Collapse progress at which the track name has finished fading out (before the edge reaches it). */
const NAME_FADE_AT = 0.6

const PILL_LEFT = 66.7
const PILL_TOP = 37.3
const PILL_HEIGHT = 20
const PILL_MAX_WIDTH = RAIL_EXPANDED_WIDTH - PILL_LEFT - 4
const PILL_PAD_LEFT = 8.7
const PILL_PAD_RIGHT = 9
const PILL_GAP = 7
const PILL_FX_SIZE = 12
const PILL_LABEL_SIZE = 13
const PILL_LABEL_SLIDE = 12
const PILL_LABEL_FADE_AT = 0.4
const PLUS_FADE_START = 0.14
const PLUS_FADE_END = 0.4
const MORPH_START = 0.04
const MORPH_END = 0.94

// Collapsed rail badge, measured from the same capture.
const BADGE_LEFT = 8
const BADGE_TOP = 53
const BADGE_WIDTH = 19.7
const BADGE_HEIGHT = 15.7
const BADGE_FX_SIZE = 10

const ADD_BUTTON_INSET = 4
const ADD_BUTTON_HEIGHT = 48

const INK: Rgb = [1, 1, 1]
const WHITE: Rgb = [255, 255, 255]
const PRESET_BOTTOM_BG: Rgb = [47, 47, 47]

type Rgb = readonly [number, number, number]

interface RailRow {
  cover: HTMLElement
  name: HTMLElement
  pill: HTMLElement
  fx: HTMLElement
  plus: HTMLElement | null
  label: HTMLElement | null
  color: Rgb
  hasPreset: boolean
  expandedWidth: number
  fxWidth: number
  plusWidth: number
}

export interface MobileTrackRailHandle {
  /** Pixels the timeline has scrolled past the playhead anchor (playhead × pxPerBeat). Drives the collapse. */
  setOffset: (px: number) => void
}

const lerp = (from: number, to: number, t: number) => from + (to - from) * t
const smooth = (t: number) => t * t * (3 - 2 * t)

function parseHex(hex: string): Rgb {
  const value = hex.replace("#", "")
  const full = value.length === 3 ? value.split("").map((c) => c + c).join("") : value
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ]
}

function mixRgb(from: Rgb, to: Rgb, t: number): Rgb {
  return [
    Math.round(lerp(from[0], to[0], t)),
    Math.round(lerp(from[1], to[1], t)),
    Math.round(lerp(from[2], to[2], t)),
  ]
}

function cssRgba(color: Rgb, alpha: number): string {
  return alpha >= 0.999
    ? `rgb(${color[0]}, ${color[1]}, ${color[2]})`
    : `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${alpha.toFixed(3)})`
}

/**
 * The track column over the timeline. At 00:00 each header fills the gutter left of beat 0 with the
 * mic, track name and FX pill; scrolling slides the header's open edge along with the beat-0 line
 * until only the mic column remains. Every per-frame value is a pure function of the scroll offset
 * and is written straight to the DOM, so playback and swipes stay at display refresh with no React
 * renders and no timed transitions.
 */
export const MobileTrackRail = forwardRef<
  MobileTrackRailHandle,
  {
    tracks: Track[]
    selectedTrackId: string
    presets: FxPreset[]
    onSelectTrack: (id: string) => void
    onOpenFx: () => void
    onAddTrack: () => void
  }
>(function MobileTrackRail({ tracks, selectedTrackId, presets, onSelectTrack, onOpenFx, onAddTrack }, ref) {
  const rootRef = useRef<HTMLDivElement | null>(null)
  const addRef = useRef<HTMLButtonElement | null>(null)
  const rowsRef = useRef<RailRow[]>([])
  const offsetRef = useRef(0)
  const appliedRef = useRef(-1)

  const collect = useCallback(() => {
    const root = rootRef.current
    if (!root) return
    const rows: RailRow[] = []
    root.querySelectorAll<HTMLElement>("[data-rail-row]").forEach((row) => {
      const cover = row.querySelector<HTMLElement>("[data-rail-cover]")
      const name = row.querySelector<HTMLElement>("[data-rail-name]")
      const pill = row.querySelector<HTMLElement>("[data-rail-pill]")
      const fx = row.querySelector<HTMLElement>("[data-rail-fx]")
      if (!cover || !name || !pill || !fx) return
      const plus = row.querySelector<HTMLElement>("[data-rail-plus]")
      const label = row.querySelector<HTMLElement>("[data-rail-label]")
      // Natural pill width is measured unconstrained; the inline animated width is overwritten after.
      pill.style.width = "max-content"
      const natural = pill.getBoundingClientRect().width
      rows.push({
        cover,
        name,
        pill,
        fx,
        plus,
        label,
        color: parseHex(row.dataset.railColor ?? "#ffffff"),
        hasPreset: row.dataset.railPreset === "true",
        expandedWidth: Math.min(natural, PILL_MAX_WIDTH),
        fxWidth: fx.offsetWidth,
        plusWidth: plus?.offsetWidth ?? 0,
      })
    })
    rowsRef.current = rows
  }, [])

  const apply = useCallback((px: number) => {
    const progress = clamp(px / RAIL_COLLAPSE_TRAVEL, 0, 1)
    if (Math.abs(progress - appliedRef.current) < 0.0004) return
    appliedRef.current = progress

    const width = RAIL_EXPANDED_WIDTH - RAIL_COLLAPSE_TRAVEL * progress
    const coverShift = width - RAIL_EXPANDED_WIDTH

    const nameOut = smooth(clamp(progress / NAME_FADE_AT, 0, 1))
    const labelOut = smooth(clamp(progress / PILL_LABEL_FADE_AT, 0, 1))
    const plusOut = clamp((progress - PLUS_FADE_START) / (PLUS_FADE_END - PLUS_FADE_START), 0, 1)
    const morph = smooth(clamp((progress - MORPH_START) / (MORPH_END - MORPH_START), 0, 1))

    const pillX = lerp(PILL_LEFT, BADGE_LEFT, morph)
    const pillY = lerp(PILL_TOP, BADGE_TOP, morph)
    const pillH = lerp(PILL_HEIGHT, BADGE_HEIGHT, morph)
    const fxScale = lerp(1, BADGE_FX_SIZE / PILL_FX_SIZE, morph)
    const presetAlpha = lerp(0.45, 0.6, morph)
    const plainAlpha = lerp(1, 0.6, morph)
    const plainText = mixRgb(WHITE, INK, morph)

    const coverTransform = `translate3d(${coverShift.toFixed(2)}px, 0, 0)`
    const nameTransform = `translate3d(${(-NAME_SLIDE * nameOut).toFixed(2)}px, 0, 0)`
    const nameOpacity = (1 - nameOut).toFixed(3)
    const pillTransform = `translate3d(${pillX.toFixed(2)}px, ${pillY.toFixed(2)}px, 0)`

    for (const row of rowsRef.current) {
      row.cover.style.transform = coverTransform
      row.name.style.transform = nameTransform
      row.name.style.opacity = nameOpacity

      row.pill.style.transform = pillTransform
      row.pill.style.width = `${lerp(row.expandedWidth, BADGE_WIDTH, morph).toFixed(2)}px`
      row.pill.style.height = `${pillH.toFixed(2)}px`
      if (row.hasPreset) {
        row.pill.style.backgroundColor = cssRgba(row.color, presetAlpha)
        row.pill.style.color = cssRgba(INK, 1)
      } else {
        row.pill.style.backgroundColor = cssRgba(mixRgb(PRESET_BOTTOM_BG, row.color, morph), plainAlpha)
        row.pill.style.color = cssRgba(plainText, 1)
      }

      // The FX letters stay put while the pill shrinks around them, then settle centred in the badge.
      const fxCenter = PILL_PAD_LEFT + row.plusWidth + row.fxWidth / 2
      const fxShift = (BADGE_WIDTH / 2 - fxCenter) * morph
      row.fx.style.transform = `translate3d(${fxShift.toFixed(2)}px, 0, 0) scale(${fxScale.toFixed(4)})`
      if (row.plus) row.plus.style.opacity = (1 - plusOut).toFixed(3)
      if (row.label) {
        row.label.style.opacity = (1 - labelOut).toFixed(3)
        row.label.style.transform = `translate3d(${(-PILL_LABEL_SLIDE * labelOut).toFixed(2)}px, 0, 0)`
      }
    }

    if (addRef.current) addRef.current.style.width = `${(width - ADD_BUTTON_INSET * 2).toFixed(2)}px`
  }, [])

  const setOffset = useCallback(
    (px: number) => {
      offsetRef.current = px
      apply(px)
    },
    [apply],
  )

  useImperativeHandle(ref, () => ({ setOffset }), [setOffset])

  // Re-collect and re-measure whenever the rows or their pill labels change.
  useLayoutEffect(() => {
    collect()
    appliedRef.current = -1
    apply(offsetRef.current)
  }, [tracks, presets, selectedTrackId, collect, apply])

  // Pixel widths depend on the webfont, so measure again once BandLab Sans has loaded.
  useLayoutEffect(() => {
    const refresh = () => {
      collect()
      appliedRef.current = -1
      apply(offsetRef.current)
    }
    void document.fonts?.ready.then(refresh)
    document.fonts?.addEventListener?.("loadingdone", refresh)
    return () => document.fonts?.removeEventListener?.("loadingdone", refresh)
  }, [collect, apply])

  return (
    <div ref={rootRef} className="pointer-events-none relative" style={{ width: RAIL_EXPANDED_WIDTH }}>
      {tracks.map((track, row) => {
        const colorHex = track.color ?? TRACK_COLORS[row % TRACK_COLORS.length]
        const color = parseHex(colorHex)
        const isSelected = track.id === selectedTrackId
        const title = track.name || (track.kind === "voice" ? "Voice/Audio" : `Track ${row + 1}`)
        const preset = track.fxPresetId ? (presets.find((candidate) => candidate.id === track.fxPresetId) ?? null) : null
        const rowBackground = isSelected ? cssRgba(mixRgb(INK, color, 0.2), 1) : "rgb(1, 1, 1)"
        return (
          <div
            key={track.id}
            data-rail-row=""
            data-rail-color={colorHex}
            data-rail-preset={preset ? "true" : "false"}
            className="relative"
            style={{ height: ROW_HEIGHT }}
          >
            {/* Opaque row strip whose right edge is the header's open edge; it only ever moves by transform. */}
            <div
              data-rail-cover=""
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-0 h-full will-change-transform"
              style={{ width: RAIL_EXPANDED_WIDTH, backgroundColor: rowBackground }}
            />

            <button
              type="button"
              aria-label={`Select ${title}`}
              aria-pressed={isSelected}
              title={title}
              onClick={() => onSelectTrack(track.id)}
              className="pointer-events-auto absolute top-[13.6px] left-[5.8px] flex size-11 items-center justify-center rounded-full active:bg-white/10"
              style={{ color: colorHex }}
            >
              <MobileIconTrackMic size={22} />
            </button>

            <span
              data-rail-name=""
              aria-hidden="true"
              className="pointer-events-none absolute block overflow-hidden text-ellipsis whitespace-nowrap will-change-transform"
              style={{
                left: NAME_LEFT,
                top: NAME_TOP,
                maxWidth: NAME_MAX_WIDTH,
                color: colorHex,
                fontSize: 15,
                lineHeight: "18px",
                fontWeight: 600,
              }}
            >
              {title}
            </span>

            <button
              type="button"
              data-rail-pill=""
              aria-label={preset ? `${title} effects: ${preset.name}` : `${title} effects`}
              title={preset ? `FX: ${preset.name}` : "Add FX"}
              onClick={() => {
                onSelectTrack(track.id)
                onOpenFx()
              }}
              className="pointer-events-auto absolute top-0 left-0 flex items-center overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-white/80"
              style={{
                height: PILL_HEIGHT,
                width: "max-content",
                paddingLeft: PILL_PAD_LEFT,
                paddingRight: PILL_PAD_RIGHT,
                borderRadius: 999,
                backgroundColor: preset ? cssRgba(color, 0.45) : cssRgba(PRESET_BOTTOM_BG, 1),
                color: preset ? cssRgba(INK, 1) : cssRgba(WHITE, 1),
                willChange: "transform, width",
              }}
            >
              {preset ? null : (
                <span
                  data-rail-plus=""
                  aria-hidden="true"
                  className="shrink-0 italic"
                  style={{ fontSize: PILL_FX_SIZE, fontWeight: 700, lineHeight: 1 }}
                >
                  +
                </span>
              )}
              <span
                data-rail-fx=""
                aria-hidden="true"
                className="shrink-0 italic"
                style={{
                  fontSize: PILL_FX_SIZE,
                  fontWeight: 700,
                  lineHeight: 1,
                  transformOrigin: "center center",
                }}
              >
                FX
              </span>
              {preset ? (
                <span
                  data-rail-label=""
                  className="min-w-0 overflow-hidden text-ellipsis whitespace-nowrap will-change-transform"
                  style={{ marginLeft: PILL_GAP, fontSize: PILL_LABEL_SIZE, fontWeight: 500, lineHeight: 1 }}
                >
                  {preset.name}
                </span>
              ) : null}
            </button>
          </div>
        )
      })}

      <button
        ref={addRef}
        type="button"
        aria-label="Add track"
        title="Add track"
        onClick={onAddTrack}
        className="pointer-events-auto absolute flex items-center justify-center rounded-[10px] bg-panel-2 text-fg active:bg-white/20"
        style={{
          left: ADD_BUTTON_INSET,
          top: tracks.length * ROW_HEIGHT + ADD_BUTTON_INSET,
          height: ADD_BUTTON_HEIGHT,
          width: RAIL_EXPANDED_WIDTH - ADD_BUTTON_INSET * 2,
        }}
      >
        <MobileIconPlus size={19} />
      </button>
    </div>
  )
})
