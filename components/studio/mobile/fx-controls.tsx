"use client"

import { useEffect, type ReactNode } from "react"
import { X } from "lucide-react"
import { cn } from "@/lib/utils"
import { DEFAULT_PRESET_COVER } from "./fx-presets"

export function FxSlider({
  id,
  label,
  value,
  min,
  max,
  step,
  onChange,
  onCommit,
  disabled,
  className,
}: {
  id?: string
  label: string
  value: number
  min: number
  max: number
  step: number
  onChange: (value: number) => void
  onCommit?: () => void
  disabled?: boolean
  className?: string
}) {
  const percent = max > min ? Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100)) : 0
  return (
    <div
      className={cn(
        "relative flex h-6 w-full items-center has-[:focus-visible]:rounded-full has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-white/50",
        disabled && "opacity-40",
        className,
      )}
    >
      <div aria-hidden="true" className="h-[3px] w-full overflow-hidden rounded-full bg-white/15">
        <div className="h-full rounded-full bg-fg" style={{ width: `${percent}%` }} />
      </div>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 size-[15px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-fg shadow-[0_1px_4px_rgba(0,0,0,0.5)]"
        style={{ left: `calc(7.5px + (100% - 15px) * ${percent / 100})` }}
      />
      <input
        id={id}
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value))}
        onPointerUp={onCommit}
        onKeyUp={onCommit}
        onBlur={onCommit}
        className="absolute inset-0 h-full w-full cursor-pointer appearance-none opacity-0 disabled:cursor-default"
      />
    </div>
  )
}

export function FxValueBox({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "flex h-8 min-w-[52px] shrink-0 items-center justify-center rounded-[8px] bg-ink px-2 text-[15px] leading-none font-medium text-fg tabular-nums",
        className,
      )}
    >
      {children}
    </span>
  )
}

export function FxToggle({
  checked,
  onChange,
  label,
  className,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
  className?: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-7 w-[46px] shrink-0 rounded-full transition-colors",
        checked ? "bg-fg" : "bg-elev-3",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute top-0.5 size-6 rounded-full shadow-[0_1px_3px_rgba(0,0,0,0.4)] transition-transform",
          checked ? "translate-x-[18px] bg-ink" : "translate-x-0.5 bg-fg",
        )}
      />
    </button>
  )
}

export function PresetCover({
  src,
  alt = "",
  className,
}: {
  src: string
  alt?: string
  className?: string
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- preset covers are small local files
    <img
      src={src}
      alt={alt}
      loading="lazy"
      draggable={false}
      onError={(event) => {
        if (event.currentTarget.getAttribute("src") === DEFAULT_PRESET_COVER) return
        event.currentTarget.src = DEFAULT_PRESET_COVER
      }}
      className={cn("pointer-events-none object-cover", className)}
    />
  )
}

export function FxDialog({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: ReactNode
}) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-[110] flex items-end justify-center bg-black/70"
      role="presentation"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[calc(100dvh-24px)] w-full flex-col rounded-t-[24px] bg-panel px-5 pt-4 pb-[max(env(safe-area-inset-bottom),20px)] shadow-[0_-16px_50px_rgba(0,0,0,0.5)]"
      >
        <div className="mb-3 flex shrink-0 items-center justify-between gap-3">
          <h2 className="text-[19px] leading-6 font-semibold text-fg">{title}</h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="flex size-9 shrink-0 items-center justify-center rounded-full text-fg-2 active:bg-white/10"
          >
            <X size={20} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
      </section>
    </div>
  )
}

export const FX_PRIMARY_BUTTON =
  "flex h-12 items-center justify-center gap-2 rounded-full bg-fg px-5 text-[15px] font-semibold text-ink active:opacity-85 disabled:opacity-40"
export const FX_SECONDARY_BUTTON =
  "flex h-12 items-center justify-center gap-2 rounded-full bg-panel-2 px-5 text-[15px] font-semibold text-fg active:bg-elev-3"
export const FX_INPUT =
  "h-12 w-full rounded-xl bg-panel-2 px-4 text-[15px] text-fg placeholder:text-fg-3 focus-visible:ring-2 focus-visible:ring-white/50 focus-visible:outline-none"
