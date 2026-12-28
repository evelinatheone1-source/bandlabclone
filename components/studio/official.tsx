"use client"

import {
  cloneElement,
  isValidElement,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from "react"
import { cn } from "@/lib/utils"

// The markup and class names in this file mirror the BandLab Studio capture.
// Every visual value lives in bandlab-official.css, extracted from that page.

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect

export type DsButtonColor =
  | "primary"
  | "secondary"
  | "tertiary"
  | "transparent"
  | "brand-red"
  | "monetization"
  | "monetization-primary"
  | "permanent-secondary-ondark"

export type DsButtonSize = "large" | "medium" | "compact" | "tiny"
export type DsIconButtonShape = "circle" | "pill"

function withClass(element: ReactNode, className: string): ReactNode {
  if (!isValidElement(element)) return element
  const node = element as ReactElement<{ className?: string }>
  return cloneElement(node, { className: cn(className, node.props.className) })
}

type DsButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  color?: DsButtonColor
  size?: DsButtonSize
  icon?: ReactNode
  iconAfter?: ReactNode
  fullWidth?: boolean
  children?: ReactNode
}

/** BandLab's `ds-button` (Save, Publish, Add Track, Get …). */
export function DsButton({
  color = "secondary",
  size = "medium",
  icon,
  iconAfter,
  fullWidth = false,
  className,
  children,
  type = "button",
  ...props
}: DsButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "ds-button",
        `ds-button-color-${color}`,
        `ds-button-size-${size}`,
        fullWidth && "ds-button-full-width",
        className,
      )}
      {...props}
    >
      {withClass(icon, "ds-button-icon")}
      {children != null ? <span className="ds-button-text">{children}</span> : null}
      {withClass(iconAfter, "ds-button-icon")}
    </button>
  )
}

type DsIconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "aria-label"> & {
  label: string
  color?: DsButtonColor
  size?: DsButtonSize
  shape?: DsIconButtonShape
  icon: ReactNode
}

/** BandLab's `ds-icon-button` (toolbar circles and pills). */
export function DsIconButton({
  label,
  color = "tertiary",
  size = "medium",
  shape = "circle",
  icon,
  className,
  type = "button",
  ...props
}: DsIconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      className={cn(
        "ds-icon-button",
        `ds-button-color-${color}`,
        `ds-icon-button-size-${size}`,
        `ds-icon-button-shape-${shape}`,
        className,
      )}
      {...props}
    >
      {withClass(icon, "ds-button-icon")}
    </button>
  )
}

type MixEditorButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  icon?: ReactNode
  toggle?: boolean
  enabled?: boolean
  children?: ReactNode
}

/** BandLab Studio's `mix-editor-button` used across the transport toolbar. */
export function MixEditorButton({
  icon,
  toggle = false,
  enabled = false,
  className,
  children,
  type = "button",
  ...props
}: MixEditorButtonProps) {
  return (
    <button
      type={type}
      className={cn("mix-editor-button", toggle && "mix-editor-toggle-button", enabled && "enabled", className)}
      {...props}
    >
      {icon}
      {children}
    </button>
  )
}

type RecordButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  recording?: boolean
}

/** The official red record control: `<button class="mix-editor-button mix-editor-toolbar-record-button"><i /></button>`. */
export function RecordButton({ recording = false, className, ...props }: RecordButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={recording}
      className={cn("mix-editor-button mix-editor-toolbar-record-button", recording && "active", className)}
      {...props}
    >
      <i aria-hidden="true" />
    </button>
  )
}

type FxPresetButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "title"> & {
  hasPreset?: boolean
}

function ProductFxPlusIcon() {
  return (
    <svg width="21" height="14" viewBox="0 0 36 24" fill="none" aria-hidden="true">
      <path
        fill="currentColor"
        d="M22.68 6h-6.4l-.52 4h3.92v2H15.5l-.8 6h-2.02l.95-7.13.88-6.87h8.17zm5.8 2.87L31.88 4h2.45l-4.85 6.92L32.92 18h-2.23l-2.52-5.2-3.65 5.2h-2.44l5.09-7.26L23.89 4h2.23zM7 10h3.5v2H7v3.5H5V12H1.5v-2H5V6.5h2z"
      />
    </svg>
  )
}

/** BandLab's per-track FX preset button (`mix-editor-track-header-preset-button`). */
export function FxPresetButton({ hasPreset = false, className, onClick, ...props }: FxPresetButtonProps) {
  return (
    <button
      type="button"
      title="Effects"
      aria-label="Effects"
      className={cn("mix-editor-track-header-preset-button", hasPreset && "has-preset", className)}
      onClick={onClick}
      {...props}
    >
      <span className="mix-editor-track-header-preset-icon">
        <ProductFxPlusIcon />
      </span>
    </button>
  )
}

export type SegmentedControlOption = {
  id: string
  label?: ReactNode
  icon?: ReactNode
  ariaLabel?: string
  title?: string
}

type SegmentedControlProps = {
  options: SegmentedControlOption[]
  value: string
  onChange: (id: string) => void
  ariaLabel: string
  className?: string
  size?: "compact" | "medium" | "large"
  contrast?: boolean
  /** Official CSS variables, for the larger touch targets of the phone layout. */
  minHeight?: number
  itemPadding?: string
  iconSize?: number
  textSize?: number
  idPrefix?: string
}

/** BandLab's `segmented-control` with its sliding pill indicator. */
export function SegmentedControl({
  options,
  value,
  onChange,
  ariaLabel,
  className,
  size = "compact",
  contrast = false,
  minHeight,
  itemPadding,
  iconSize,
  textSize,
  idPrefix,
}: SegmentedControlProps) {
  const fieldsetRef = useRef<HTMLFieldSetElement>(null)
  const [indicator, setIndicator] = useState<{ width: number; x: number } | null>(null)
  const optionIds = options.map((option) => option.id).join("|")

  useIsomorphicLayoutEffect(() => {
    const fieldset = fieldsetRef.current
    if (!fieldset) return
    const ids = optionIds.split("|")

    const measure = () => {
      const index = ids.indexOf(value)
      if (index === -1) {
        setIndicator(null)
        return
      }
      const buttons = fieldset.querySelectorAll<HTMLButtonElement>(":scope > button")
      const button = buttons[index]
      if (!button) return
      const fieldsetRect = fieldset.getBoundingClientRect()
      const buttonRect = button.getBoundingClientRect()
      const width = Math.round(buttonRect.width)
      const x = Math.round(buttonRect.left - fieldsetRect.left - 2)
      setIndicator((previous) =>
        previous && previous.width === width && previous.x === x ? previous : { width, x },
      )
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(fieldset)
    return () => observer.disconnect()
  }, [optionIds, value])

  const style = {
    ...(indicator
      ? {
          "--segmented-control-selected-item-width": `${indicator.width}px`,
          "--segmented-control-selected-item-background-position-x": `${indicator.x}px`,
        }
      : {}),
    ...(minHeight ? { "--segmented-control-min-height": `${minHeight}px` } : {}),
    ...(itemPadding ? { "--segmented-control-item-padding": itemPadding } : {}),
    ...(iconSize ? { "--segmented-control-item-icon-size": `${iconSize}px` } : {}),
    ...(textSize ? { "--segmented-control-item-text-size": `${textSize}px` } : {}),
  } as CSSProperties

  return (
    <fieldset
      ref={fieldsetRef}
      aria-label={ariaLabel}
      className={cn(
        "segmented-control",
        `segmented-control-${size}`,
        contrast ? "segmented-control-contrast-true" : "segmented-control-contrast-false",
        indicator && "active",
        className,
      )}
      style={style}
    >
      {options.map((option) => {
        const buttonId = idPrefix ? `${idPrefix}-${option.id}` : undefined
        return (
          <button
            key={option.id}
            id={buttonId}
            type="button"
            aria-label={option.ariaLabel}
            aria-pressed={option.id === value}
            title={option.title}
            onClick={() => onChange(option.id)}
          >
            {withClass(option.icon, "segmented-control-item-icon")}
            {option.label != null ? <span className="segmented-control-item-text">{option.label}</span> : null}
          </button>
        )
      })}
    </fieldset>
  )
}
