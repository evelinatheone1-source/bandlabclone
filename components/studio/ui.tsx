"use client"

import { useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react"
import { cn } from "@/lib/utils"
import { IconKnobDots, IconVolumeTicks } from "./icons"
import { clamp } from "./studio-state"

interface DragState {
  startY: number
  startValue: number
}

function useVerticalDrag(
  value: number,
  min: number,
  max: number,
  step: number,
  onChange: (value: number) => void,
  onCommit?: () => void,
  sensitivity = 180,
) {
  const drag = useRef<DragState | null>(null)
  const [dragging, setDragging] = useState(false)

  const apply = (clientY: number) => {
    const state = drag.current
    if (!state) return
    const delta = ((state.startY - clientY) / sensitivity) * (max - min)
    const raw = clamp(state.startValue + delta, min, max)
    onChange(Math.round(raw / step) * step)
  }

  return {
    dragging,
    handlers: {
      onPointerDown: (event: ReactPointerEvent<HTMLElement>) => {
        event.preventDefault()
        event.currentTarget.setPointerCapture(event.pointerId)
        drag.current = { startY: event.clientY, startValue: value }
        setDragging(true)
      },
      onPointerMove: (event: ReactPointerEvent<HTMLElement>) => {
        if (!drag.current) return
        apply(event.clientY)
      },
      onPointerUp: (event: ReactPointerEvent<HTMLElement>) => {
        if (!drag.current) return
        drag.current = null
        setDragging(false)
        event.currentTarget.releasePointerCapture(event.pointerId)
        onCommit?.()
      },
      onPointerCancel: () => {
        drag.current = null
        setDragging(false)
        onCommit?.()
      },
    },
  }
}

interface KnobProps {
  value: number
  min: number
  max: number
  step?: number
  onChange: (value: number) => void
  onCommit?: () => void
  label: ReactNode
  format?: (value: number) => string
  showScale?: boolean
  className?: string
  disabled?: boolean
  ariaLabel?: string
  valueClassName?: string
}

/** The small white rotary knob with the dotted L/R scale used for pan and reverb. */
export function Knob({
  value,
  min,
  max,
  step = 1,
  onChange,
  onCommit,
  label,
  format,
  showScale = true,
  className,
  disabled = false,
  ariaLabel,
  valueClassName,
}: KnobProps) {
  const { dragging, handlers } = useVerticalDrag(value, min, max, step, onChange, onCommit)
  const ratio = (value - min) / (max - min)
  const angle = -135 + ratio * 270
  const formatted = format ? format(value) : String(Math.round(value))

  return (
    <div
      className={cn("flex select-none flex-col items-center gap-1", className)}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label={ariaLabel ?? (typeof label === "string" ? label : undefined)}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={Math.round(value)}
      aria-disabled={disabled}
      onKeyDown={(event) => {
        if (disabled) return
        if (event.key === "ArrowUp" || event.key === "ArrowRight") {
          event.preventDefault()
          onChange(clamp(value + step, min, max))
        } else if (event.key === "ArrowDown" || event.key === "ArrowLeft") {
          event.preventDefault()
          onChange(clamp(value - step, min, max))
        }
      }}
      {...(disabled ? {} : handlers)}
      style={{ cursor: disabled ? "default" : dragging ? "ns-resize" : undefined, touchAction: "none" }}
    >
      <div className="relative flex h-8 w-10 items-center justify-center">
        {showScale ? (
          <IconKnobDots
            size={40}
            className="pointer-events-none absolute left-0 top-0 text-fg-3"
            style={{ width: 40, height: 32 }}
          />
        ) : null}
        <span
          className="studio-knob-cap"
          style={{
            transform: `rotate(${angle}deg)`,
            transition: dragging ? "none" : "transform 120ms ease-out",
          }}
        >
          <span className="studio-knob-tick" />
        </span>
      </div>
      {label || dragging ? (
        <span
          className={cn(
            "text-[12px] leading-4 text-fg-2 tabular",
            dragging && "text-fg",
            valueClassName,
          )}
        >
          {dragging && format ? formatted : label}
        </span>
      ) : null}
    </div>
  )
}

interface HSliderProps {
  valueDb: number
  toPercent: (db: number) => number
  fromPercent: (percent: number) => number
  onChange: (db: number) => void
  onCommit?: () => void
  formatValue: (db: number) => string
  ariaLabel: string
  className?: string
  accent?: string
}

export function VolumeSlider({
  valueDb,
  toPercent,
  fromPercent,
  onChange,
  onCommit,
  formatValue,
  ariaLabel,
  className,
  accent = "#b400ff",
}: HSliderProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const [dragging, setDragging] = useState(false)
  const [hover, setHover] = useState(false)
  const percent = clamp(toPercent(valueDb), 0, 1)

  const setFromClientX = (clientX: number) => {
    const el = trackRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const p = clamp((clientX - rect.left) / rect.width, 0, 1)
    const db = Math.round(fromPercent(p) * 10) / 10
    onChange(db)
  }

  return (
    <div
      className={cn("group relative flex h-6 items-center select-none", className)}
      onPointerLeave={() => setHover(false)}
      onPointerEnter={() => setHover(true)}
    >
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label={ariaLabel}
        aria-valuemin={-60}
        aria-valuemax={6}
        aria-valuenow={Math.round(valueDb)}
        aria-valuetext={formatValue(valueDb)}
        className="relative h-6 w-full cursor-pointer touch-none"
        onPointerDown={(event) => {
          event.preventDefault()
          event.currentTarget.setPointerCapture(event.pointerId)
          setDragging(true)
          setFromClientX(event.clientX)
        }}
        onPointerMove={(event) => {
          if (dragging) setFromClientX(event.clientX)
        }}
        onPointerUp={(event) => {
          if (!dragging) return
          setDragging(false)
          event.currentTarget.releasePointerCapture(event.pointerId)
          onCommit?.()
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight" || event.key === "ArrowUp") {
            event.preventDefault()
            onChange(clamp(Math.round((valueDb + 0.5) * 10) / 10, -60, 6))
          } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
            event.preventDefault()
            onChange(clamp(Math.round((valueDb - 0.5) * 10) / 10, -60, 6))
          }
        }}
      >
        <span className="absolute left-0 right-0 top-1/2 h-[2px] -translate-y-1/2 rounded-full bg-[#282c32]" />
        <span
          className="absolute left-0 top-1/2 h-[2px] -translate-y-1/2 rounded-full"
          style={{ width: `${percent * 100}%`, background: accent }}
        />
        <span className="studio-slider-thumb" style={{ left: `${percent * 100}%` }} />
      </div>
      {(dragging || hover) && (
        <div className="pointer-events-none absolute -top-6 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-[2px] bg-[#282c32] px-1 text-[14px] leading-5 text-white tabular shadow-[0_2px_8px_2px_rgba(0,0,0,0.25)]">
          {formatValue(valueDb)}
        </div>
      )}
    </div>
  )
}

interface VSliderProps {
  value: number
  min: number
  max: number
  step?: number
  toPercent: (value: number) => number
  fromPercent: (percent: number) => number
  onChange: (value: number) => void
  onCommit?: () => void
  formatValue: (value: number) => string
  label: string
  ariaLabel: string
}

export function VerticalSlider({
  value,
  min,
  max,
  step = 0.1,
  toPercent,
  fromPercent,
  onChange,
  onCommit,
  formatValue,
  label,
  ariaLabel,
}: VSliderProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const [dragging, setDragging] = useState(false)
  const percent = clamp(toPercent(value), 0, 1)

  const setFromClientY = (clientY: number) => {
    const el = trackRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const p = clamp(1 - (clientY - rect.top) / rect.height, 0, 1)
    const next = fromPercent(p)
    onChange(Math.round(next / step) * step)
  }

  return (
    <div className="flex flex-col items-center">
      <div className="flex items-start gap-[3px]">
        <IconVolumeTicks size={140} className="text-[#7e8999] opacity-50" style={{ width: 14, height: 140 }} />
        <div
          ref={trackRef}
          role="slider"
          tabIndex={0}
          aria-label={ariaLabel}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={Math.round(value * 10) / 10}
          aria-valuetext={formatValue(value)}
          className="relative h-[140px] w-6 cursor-pointer touch-none"
          onPointerDown={(event) => {
            event.preventDefault()
            event.currentTarget.setPointerCapture(event.pointerId)
            setDragging(true)
            setFromClientY(event.clientY)
          }}
          onPointerMove={(event) => {
            if (dragging) setFromClientY(event.clientY)
          }}
          onPointerUp={(event) => {
            if (!dragging) return
            setDragging(false)
            event.currentTarget.releasePointerCapture(event.pointerId)
            onCommit?.()
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowUp") {
              event.preventDefault()
              onChange(clamp(value + step, min, max))
            } else if (event.key === "ArrowDown") {
              event.preventDefault()
              onChange(clamp(value - step, min, max))
            }
          }}
        >
          <span className="absolute left-1/2 top-0 h-full w-[2px] -translate-x-1/2 rounded-full bg-[#282c32]" />
          <span
            className="absolute bottom-0 left-1/2 w-[2px] -translate-x-1/2 rounded-full bg-accent"
            style={{ height: `${percent * 100}%` }}
          />
          <span className="studio-vertical-slider-thumb" style={{ top: `${(1 - percent) * 100}%` }} />
        </div>
        <IconVolumeTicks size={140} className="text-[#7e8999] opacity-50" style={{ width: 14, height: 140 }} />
      </div>
      <span className={cn("mt-1 text-[12px] leading-4 text-fg-2 tabular", dragging && "text-fg")}>
        {dragging ? formatValue(value) : label}
      </span>
    </div>
  )
}

interface SwitchProps {
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
  className?: string
}

export function Switch({ checked, onChange, label, className }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-5 w-9 shrink-0 rounded-full transition-colors duration-150",
        checked ? "bg-accent" : "bg-elev-2",
        className,
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 size-4 rounded-full bg-panel transition-transform duration-150",
          checked ? "translate-x-[18px]" : "translate-x-0.5",
        )}
      />
    </button>
  )
}
