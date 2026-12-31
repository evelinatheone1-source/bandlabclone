// Clip action glyphs traced to match the BandLab iOS studio clip toolbar and three-dot menu.
import type { ReactNode, SVGProps } from "react"

type IconProps = Omit<SVGProps<SVGSVGElement>, "width" | "height"> & { size?: number }

function Stroke({ size = 22, children, ...props }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  )
}

export function ClipIconTrash(props: IconProps) {
  return (
    <Stroke {...props}>
      <path d="M4.2 7h15.6" />
      <path d="M9.4 7V4.9c0-.5.4-.9.9-.9h3.4c.5 0 .9.4.9.9V7" />
      <path d="M6.6 7l.8 11c.1 1 .9 1.8 1.9 1.8h5.4c1 0 1.8-.8 1.9-1.8l.8-11" />
      <path d="M10.2 10.8v5.4M13.8 10.8v5.4" />
    </Stroke>
  )
}

export function ClipIconCopy(props: IconProps) {
  return (
    <Stroke {...props}>
      <rect x="8.6" y="8.6" width="11" height="11" rx="2.4" />
      <path d="M15.4 8.6V6.8c0-1-.8-1.8-1.8-1.8H6.8c-1 0-1.8.8-1.8 1.8v6.8c0 1 .8 1.8 1.8 1.8h1.8" />
    </Stroke>
  )
}

export function ClipIconPaste(props: IconProps) {
  return (
    <Stroke {...props}>
      <rect x="5" y="5" width="14" height="16" rx="2.6" />
      <rect x="9" y="2.8" width="6" height="4" rx="1.3" fill="currentColor" stroke="none" />
    </Stroke>
  )
}

export function ClipIconTrim(props: IconProps) {
  return (
    <Stroke {...props}>
      <path d="M9.4 4.8H5.6v14.4h3.8" />
      <path d="M14.6 4.8h3.8v14.4h-3.8" />
      <path d="M12 3.6v16.8" strokeDasharray="1.8 2.6" />
    </Stroke>
  )
}

export function ClipIconLoop(props: IconProps) {
  return (
    <Stroke {...props}>
      <path d="M19.4 12a7.4 7.4 0 1 1-2.5-5.5" />
      <path d="M19.6 3.6v4.2h-4.2" />
    </Stroke>
  )
}

export function ClipIconAi(props: IconProps) {
  return (
    <Stroke {...props}>
      <rect x="3.4" y="5.2" width="17.2" height="15.6" rx="3.6" />
      <path d="M7.4 16.6l2.2-6.4 2.2 6.4" />
      <path d="M8.1 14.4h3" />
      <path d="M15.6 10.2v6.4" />
      <path
        d="M18.9 1.4l.7 1.9 1.9.7-1.9.7-.7 1.9-.7-1.9-1.9-.7 1.9-.7.7-1.9z"
        fill="currentColor"
        stroke="none"
      />
    </Stroke>
  )
}

export function ClipIconMore(props: IconProps) {
  return (
    <svg width={props.size ?? 22} height={props.size ?? 22} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="5.2" cy="12" r="1.9" />
      <circle cx="12" cy="12" r="1.9" />
      <circle cx="18.8" cy="12" r="1.9" />
    </svg>
  )
}

export function ClipIconChevronRight(props: IconProps) {
  return (
    <Stroke {...props} strokeWidth={2}>
      <path d="M9.4 5.4L16 12l-6.6 6.6" />
    </Stroke>
  )
}

export function ClipIconChevronUp(props: IconProps) {
  return (
    <Stroke {...props} strokeWidth={2.1}>
      <path d="M5.4 15.2L12 8.6l6.6 6.6" />
    </Stroke>
  )
}

export function ClipIconShift(props: IconProps) {
  return (
    <Stroke {...props}>
      <path d="M9.2 6.6L3.8 12l5.4 5.4" />
      <path d="M14.8 6.6l5.4 5.4-5.4 5.4" />
      <path d="M12 4.4v15.2" />
    </Stroke>
  )
}

export function ClipIconGain(props: IconProps) {
  return (
    <Stroke {...props}>
      <path d="M3.4 9.4h3.3L11.6 5.4v13.2L6.7 14.6H3.4z" />
      <path d="M15.2 9.4a3.9 3.9 0 0 1 0 5.2" />
      <path d="M18 7a7.6 7.6 0 0 1 0 10" />
    </Stroke>
  )
}

export function ClipIconNormalize(props: IconProps) {
  return (
    <Stroke {...props}>
      <path d="M4 3.8h16M4 20.2h16" />
      <path d="M12 7.4v9.2" />
      <path d="M12 7.4l-2.5 2.6M12 7.4l2.5 2.6" />
      <path d="M12 16.6l-2.5-2.6M12 16.6l2.5-2.6" />
    </Stroke>
  )
}

export function ClipIconTranspose(props: IconProps) {
  return (
    <Stroke {...props}>
      <circle cx="6" cy="17.4" r="2.3" />
      <path d="M8.3 17.4V6.6l5.4-1.5v3" />
      <path d="M18.4 4.8v14.4" />
      <path d="M18.4 4.8l-2.1 2.2M18.4 4.8l2.1 2.2" />
      <path d="M18.4 19.2l-2.1-2.2M18.4 19.2l2.1-2.2" />
    </Stroke>
  )
}

export function ClipIconTimestretch(props: IconProps) {
  return (
    <Stroke {...props}>
      <path d="M6.8 4.6C3.6 8.2 3.6 15.8 6.8 19.4" />
      <path d="M17.2 4.6c3.2 3.6 3.2 11.2 0 14.8" />
      <path d="M8.4 12h7.2" />
      <path d="M8.4 12l2.3-2.3M8.4 12l2.3 2.3" />
      <path d="M15.6 12l-2.3-2.3M15.6 12l-2.3 2.3" />
    </Stroke>
  )
}

export function ClipIconFade(props: IconProps) {
  return (
    <Stroke {...props}>
      <path d="M4.6 17.6L10.4 6.4" />
      <path d="M19.4 17.6L13.6 6.4" />
      <circle cx="4.4" cy="5.2" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="19.6" cy="5.2" r="1.4" fill="currentColor" stroke="none" />
    </Stroke>
  )
}

export function ClipIconDenoise(props: IconProps) {
  return (
    <Stroke {...props}>
      <path d="M4.4 19.6L15 9" />
      <path d="M13.5 7.5l3 3" />
      <path d="M18.4 2.8v2.6M17.1 4.1h2.6" />
      <path d="M20.8 9.6v2M19.8 10.6h2" />
      <path d="M12.8 2.8v1.8M11.9 3.7h1.8" />
    </Stroke>
  )
}

export function ClipIconReverse(props: IconProps) {
  return (
    <Stroke {...props}>
      <path d="M20 8H4" />
      <path d="M4 8l3.4-3.2M4 8l3.4 3.2" />
      <path d="M4 16h16" />
      <path d="M20 16l-3.4-3.2M20 16l-3.4 3.2" />
    </Stroke>
  )
}

export function ClipIconCrown(props: IconProps) {
  return (
    <svg width={props.size ?? 20} height={props.size ?? 20} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M3 18.2h18v1.6H3zM3.6 15.6l-1-8.1 5.1 3.4L12 5.2l4.3 5.7 5.1-3.4-1 8.1z" />
    </svg>
  )
}
