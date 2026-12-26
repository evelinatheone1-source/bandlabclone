// Icons traced from the BandLab web app markup so the shell matches the reference.
import type { ReactNode, SVGProps } from "react"

export type IconProps = SVGProps<SVGSVGElement> & { size?: number }

function Svg({ size = 20, children, ...props }: IconProps & { children: ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      {children}
    </svg>
  )
}

export function IconHome({ size = 20, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M13 12v5h-2v-5zM12.06.66 22 9.54V18a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V9.53zM4 10.44V18c0 1.1.9 2 2 2h12a2 2 0 0 0 2-2v-7.57l-7.95-7.1z"
        clipRule="evenodd"
      />
    </Svg>
  )
}

export function IconHomeFilled({ size = 20, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M2 9.53 12.06.66 22 9.54V18a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4zm11 7.97V12h-2v5.5z"
        clipRule="evenodd"
      />
    </Svg>
  )
}

export function IconFeed({ size = 20, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M18 9.5a4 4 0 0 1 4 4v5a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4v-5a4 4 0 0 1 4-4zm-12 2a2 2 0 0 0-2 2v5c0 1.1.9 2 2 2h12a2 2 0 0 0 2-2v-5a2 2 0 0 0-2-2z"
        clipRule="evenodd"
      />
      <path fill="currentColor" d="M19 7.5H5v-2h14zm-2-4H7v-2h10z" />
    </Svg>
  )
}

export function IconFeedFilled({ size = 20, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path
        fill="currentColor"
        d="M18 9.5a4 4 0 0 1 4 4v5a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4v-5a4 4 0 0 1 4-4zm1-2H5v-2h14zm-2-4H7v-2h10z"
      />
    </Svg>
  )
}

export function IconStar({ size = 20, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path
        fill="currentColor"
        d="M12.93 1.63a1 1 0 0 0-1.86 0L8.51 8l-6.85.46a1 1 0 0 0-.57 1.77l5.27 4.4-1.68 6.66a1 1 0 0 0 1.5 1.1L12 18.72l5.82 3.65a1 1 0 0 0 1.5-1.09l-1.14-4.54-1.73 1.34.32 1.28-4.77-3-4.77 3L8.6 13.9l-4.32-3.6 5.62-.4L12 4.68l2.1 5.23 5.62.38-4.32 3.61.52 2.07 1.56-1.24-5.78-3.26z"
      />
    </Svg>
  )
}

export function IconStarFilled({ size = 20, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path
        fill="currentColor"
        d="M12 1a1 1 0 0 1 .93.63L15.49 8l6.85.46a1 1 0 0 1 .57 1.77l-4.28 3.58L12 18.73l-5.8 3.65a1 1 0 0 1-1.5-1.09l1.67-6.66-5.27-4.4a1 1 0 0 1 .57-1.77L8.51 8l2.56-6.37A1 1 0 0 1 12 1"
      />
    </Svg>
  )
}

export function IconLibrary({ size = 20, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M12 7h5v2h-3v6a3 3 0 1 1-2-2.83zm-1 7a1 1 0 1 1 0 2 1 1 0 0 1 0-2m-.47-12-2.5 3H1v12.9C1 20.2 2.93 22 5.23 22h13.54c2.3 0 4.23-1.8 4.23-4.1V4a2 2 0 0 0-2-2zm.94 2H21v13.9c0 1.12-.96 2.1-2.23 2.1H5.23A2.17 2.17 0 0 1 3 17.9V7h5.97z"
        clipRule="evenodd"
      />
    </Svg>
  )
}

export function IconLibraryFilled({ size = 20, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path fill="currentColor" d="M11 14a1 1 0 1 1 0 2 1 1 0 0 1 0-2" />
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="m8.03 5 2.5-3H21a2 2 0 0 1 2 2v13.9c0 2.3-1.93 4.1-4.23 4.1H5.23C2.93 22 1 20.2 1 17.9V5zM12 7h5v2h-3v6a3 3 0 1 1-2-2.83z"
        clipRule="evenodd"
      />
    </Svg>
  )
}

export function IconBell({ size = 20, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M13 1v2.06c1.62.2 3.2.92 4.44 1.95a6.7 6.7 0 0 1 2.6 5.13v4.81c0 .45.14 1.03.41 1.44l.81.97A1 1 0 0 1 20.5 19h-17a1 1 0 0 1-.75-1.66l.84-.95c.23-.32.42-.94.42-1.44v-4.81a6.7 6.7 0 0 1 2.61-5.13A9 9 0 0 1 11 3.07V1zM7.9 6.55A4.7 4.7 0 0 0 6 10.14v4.81A5 5 0 0 1 5.55 17H18.5a5 5 0 0 1-.46-2.05v-4.81c0-1.35-.71-2.62-1.88-3.59A6.7 6.7 0 0 0 12.04 5 6.7 6.7 0 0 0 7.9 6.55"
        clipRule="evenodd"
      />
      <path fill="currentColor" d="M14 21h-4v2h4z" />
    </Svg>
  )
}

export function IconBellFilled({ size = 20, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path
        fill="currentColor"
        d="M13 1v2.06c1.62.2 3.2.92 4.44 1.95a6.7 6.7 0 0 1 2.6 5.13v4.81c0 .45.14 1.03.41 1.44l.81.97A1 1 0 0 1 20.5 19h-17a1 1 0 0 1-.75-1.66l.84-.95c.23-.32.42-.94.42-1.44v-4.81a6.7 6.7 0 0 1 2.61-5.13A9 9 0 0 1 11 3.07V1zm.93 20h-3.86v2h3.86z"
      />
    </Svg>
  )
}

export function IconChat({ size = 20, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M11.5 3a8.5 8.5 0 1 0 4.55 15.68l.36-.23 3.88.91-1.45-3.55.22-.41A8.5 8.5 0 0 0 11.5 3M1 11.5a10.5 10.5 0 1 1 20.04 4.4l1.83 4.5a1 1 0 0 1-1.15 1.35l-4.96-1.16A10.5 10.5 0 0 1 1 11.5"
        clipRule="evenodd"
      />
    </Svg>
  )
}

export function IconSearch({ size = 16, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M10 1a9 9 0 1 0 0 18 9 9 0 0 0 0-18m-7 9a7 7 0 1 1 14 0 7 7 0 0 1-14 0"
        clipRule="evenodd"
      />
      <path fill="currentColor" d="m22.7 21.3-4-4-1.4 1.4 4 4z" />
    </Svg>
  )
}

export function IconX({ size = 16, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path fill="currentColor" d="m12 13.41 6.8 6.8 1.4-1.42L13.42 12l6.8-6.8-1.42-1.4-6.8 6.78-6.8-6.8L3.8 5.2l6.78 6.8-6.8 6.8 1.42 1.4z" />
    </Svg>
  )
}

export function IconPlus({ size = 16, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path fill="currentColor" d="M11 13v8h2v-8h8v-2h-8V3h-2v8H3v2z" />
    </Svg>
  )
}

export function IconChevronDown({ size = 16, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path fill="currentColor" fillRule="evenodd" d="m12 16 .7.7-.7.71-7.7-7.7 1.4-1.42 6.3 6.3 6.3-6.3 1.4 1.42-7 7z" clipRule="evenodd" />
    </Svg>
  )
}

export function IconChevronUp({ size = 16, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path fill="currentColor" fillRule="evenodd" d="m12 6.59 7.7 7.7-1.4 1.42L12 9.4l-6.3 6.3-1.4-1.42z" clipRule="evenodd" />
    </Svg>
  )
}

export function IconChevronRight({ size = 16, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path fill="currentColor" fillRule="evenodd" d="m14.59 12-6.3-6.3 1.42-1.4 7.7 7.7-7.7 7.7-1.42-1.4z" clipRule="evenodd" />
    </Svg>
  )
}

export function IconDotsHorizontal({ size = 20, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path
        fill="currentColor"
        d="M4 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4m8 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4m8 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4"
      />
    </Svg>
  )
}

export function IconProducts({ size = 20, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path
        fill="currentColor"
        d="M7 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8M5 7a2 2 0 1 1 4 0 2 2 0 0 1-4 0m2 6a4 4 0 1 0 0 8 4 4 0 0 0 0-8m-2 4a2 2 0 1 1 4 0 2 2 0 0 1-4 0m8-10a4 4 0 1 1 8 0 4 4 0 0 1-8 0m4-2a2 2 0 1 0 0 4 2 2 0 0 0 0-4m0 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8m-2 4a2 2 0 1 1 4 0 2 2 0 0 1-4 0"
      />
    </Svg>
  )
}

export function IconProductsFilled({ size = 20, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path
        fill="currentColor"
        d="M7 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8m0 10a4 4 0 1 0 0 8 4 4 0 0 0 0-8M17 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8m0 10a4 4 0 1 0 0 8 4 4 0 0 0 0-8"
      />
    </Svg>
  )
}

export function IconHeart({ size = 20, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M18.75 4.44c-2.05-1.09-4.87-.06-5.83 2.13a1 1 0 0 1-1.84 0 4.4 4.4 0 0 0-5.83-2.13C3.82 5.18 2.94 6.88 3 8.74c.06 1.75.61 2.74 1.88 4.4A28 28 0 0 0 12 19.8a27 27 0 0 0 7.11-6.64c1.27-1.7 1.83-2.67 1.89-4.42.06-1.85-.83-3.56-2.25-4.3m.93-1.77A6.35 6.35 0 0 0 12 4.3a6.4 6.4 0 0 0-7.68-1.64C2.1 3.83.92 6.34 1 8.81c.09 2.36.92 3.75 2.29 5.55a31 31 0 0 0 8.16 7.48 1 1 0 0 0 1.1 0 30 30 0 0 0 8.17-7.5c1.34-1.79 2.2-3.16 2.28-5.53.08-2.45-1.08-4.98-3.32-6.14"
        clipRule="evenodd"
      />
    </Svg>
  )
}

export function IconHeartFilled({ size = 20, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path
        fill="currentColor"
        d="M12 4.3a6.35 6.35 0 0 1 7.68-1.63c2.24 1.16 3.4 3.69 3.32 6.14-.08 2.37-.94 3.74-2.28 5.54a30 30 0 0 1-8.17 7.49 1 1 0 0 1-1.1 0 31 31 0 0 1-8.16-7.48C1.92 12.56 1.1 11.16 1 8.8.91 6.34 2.1 3.83 4.32 2.66A6.4 6.4 0 0 1 12 4.3"
      />
    </Svg>
  )
}

export function IconPlay({ size = 20, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path fill="currentColor" d="M7.57 2.18A1 1 0 0 0 6 3v18a1 1 0 0 0 1.57.82l13-9a1 1 0 0 0 0-1.64z" />
    </Svg>
  )
}

export function IconPause({ size = 20, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path
        fill="currentColor"
        d="M5 4a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1zm9 0a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1z"
      />
    </Svg>
  )
}

export function IconSkipBack({ size = 20, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path
        fill="currentColor"
        d="M6 4a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1zm16-.13v16.26a1 1 0 0 1-1.55.83l-12.2-8.13a1 1 0 0 1 0-1.66l12.2-8.13a1 1 0 0 1 1.55.83"
      />
    </Svg>
  )
}

export function IconSkipForward({ size = 20, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path
        fill="currentColor"
        d="M18 4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1zM2 3.87v16.26a1 1 0 0 0 1.55.83l12.2-8.13a1 1 0 0 0 0-1.66L3.55 3.04A1 1 0 0 0 2 3.87"
      />
    </Svg>
  )
}

export function IconVolumeX({ size = 20, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M8.48 3.4A2 2 0 0 1 12 4.7v14.6a2 2 0 0 1-3.52 1.3L4.54 16H2a2 2 0 0 1-2-2v-4c0-1.1.9-2 2-2h2.54zM10 19.3V4.7L6.06 9.3a2 2 0 0 1-1.52.7H2v4h2.54a2 2 0 0 1 1.52.7z"
        clipRule="evenodd"
      />
      <path
        fill="currentColor"
        d="m17.77 12-2.48 2.47 1.42 1.42 2.47-2.48 2.48 2.48 1.41-1.42L20.6 12l2.47-2.47-1.41-1.42-2.48 2.48-2.47-2.48-1.42 1.42z"
      />
    </Svg>
  )
}

export function IconVolume({ size = 20, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M12 4.7a2 2 0 0 0-3.52-1.3L4.54 8H2a2 2 0 0 0-2 2v4c0 1.1.9 2 2 2h2.54l3.94 4.6A2 2 0 0 0 12 19.3zm-2 0v14.6l-3.94-4.6a2 2 0 0 0-1.52-.7H2v-4h2.54a2 2 0 0 0 1.52-.7z"
        clipRule="evenodd"
      />
      <path fill="currentColor" d="M14 9v6h2V9zm8-4v14h2V5zm-4 2v10h2V7z" />
    </Svg>
  )
}

export function IconRepost({ size = 18, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path
        fill="currentColor"
        d="m23.38 10.02-8.23-8.23-1.41 1.42 5.8 5.8H11a9 9 0 0 0-9 9V22h2v-3.99a7 7 0 0 1 7-7h8.54l-5.8 5.78 1.4 1.42z"
      />
    </Svg>
  )
}

export function IconComment({ size = 18, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M3.77 3.8a9.4 9.4 0 0 1 6.7-2.8h3.06a9.5 9.5 0 0 1 7.04 15.85l-1.5-1.33A7.49 7.49 0 0 0 13.54 3h-3.06A7.4 7.4 0 0 0 5.2 5.2 7.5 7.5 0 0 0 3 10.6a7.63 7.63 0 0 0 7.7 7.4h3.45c2.29 0 4.36.74 6 2.33l1.02 1-1.4 1.43-1.01-1a6.4 6.4 0 0 0-4.6-1.76h-3.47A9.63 9.63 0 0 1 1 10.61 9.5 9.5 0 0 1 3.77 3.8"
        clipRule="evenodd"
      />
    </Svg>
  )
}

export function IconBoost({ size = 16, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path
        fill="currentColor"
        d="M14.95 1.14c.39-.4 1.05.04.82.55L12.5 8.97H20a1 1 0 0 1 .74 1.67L8.9 22.85c-.38.41-1.05 0-.84-.53l3.43-8.4H4a1 1 0 0 1-.73-1.67z"
      />
    </Svg>
  )
}

export function IconCrown({ size = 16, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path fill="currentColor" d="M19 21H5v-2h14z" />
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="m15.47 7.34 6.42-1.75-2.67 10.65-.2.76H4.99L2.1 5.6l6.42 1.75L12 1.54zm-6 2.33L4.89 8.42 6.54 15h10.93l1.64-6.58-4.58 1.25L12 5.43z"
        clipRule="evenodd"
      />
    </Svg>
  )
}

export function IconEdit({ size = 16, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M21.5 8.06a2 2 0 0 0 0-2.82l-2.59-2.59a2 2 0 0 0-2.82 0L3.54 15.19l-.67 6.1 6.09-.69zm-4.41 1.59-9.05 9.04-2.9.33.32-2.91 9.04-9.05zm1.41-1.41-2.59-2.59 1.59-1.59 2.59 2.59z"
        clipRule="evenodd"
      />
    </Svg>
  )
}

export function IconLock({ size = 16, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M6 6a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3h3v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9h3zm2 3h8V6a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2zm5 9v-5h-2v5z"
        clipRule="evenodd"
      />
    </Svg>
  )
}

export function IconQueue({ size = 18, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path fill="currentColor" d="M2 7h15V5H2zm15 15v-3h-3v-2h3v-3h2v3h3v2h-3v3zm-3-10H2v-2h12zM2 17h8v-2H2z" />
    </Svg>
  )
}

export function IconArrowUp({ size = 16, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path fill="currentColor" d="M19.2 9.8 12 2.58l-7.2 7.2 1.4 1.42L11 6.4V21h2V6.41l4.8 4.8z" />
    </Svg>
  )
}

export function IconArrowDown({ size = 16, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path fill="currentColor" d="M13 17.59V3h-2v14.59l-4.8-4.8-1.4 1.42 7.2 7.2 7.2-7.2-1.4-1.42z" />
    </Svg>
  )
}

export function IconVerified({ size = 14, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path
        fill="currentColor"
        d="m12 1.2 2.3 1.7 2.8-.2 1 2.6 2.5 1.4-.5 2.7.7 2.7-2.3 1.7-1 2.6-2.8-.2L12 22.8l-2.3-1.6-2.8.2-1-2.6-2.3-1.7.7-2.7-.5-2.7 2.5-1.4 1-2.6 2.8.2z"
      />
      <path fill="none" stroke="var(--color-ink)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="m8.4 12.3 2.5 2.5 4.9-5" />
    </Svg>
  )
}

export function IconPin({ size = 16, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M12 1.5a7.5 7.5 0 0 0-7.5 7.5c0 5.5 7.5 13.5 7.5 13.5s7.5-8 7.5-13.5A7.5 7.5 0 0 0 12 1.5m0 10a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5"
        clipRule="evenodd"
      />
    </Svg>
  )
}

export function IconTag({ size = 16, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M2 2h9.6a2 2 0 0 1 1.42.59l8.4 8.4a2 2 0 0 1 0 2.82l-8.6 8.6a2 2 0 0 1-2.83 0l-8.4-8.4A2 2 0 0 1 1 12.6V3a1 1 0 0 1 1-1m6 5.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0"
        clipRule="evenodd"
      />
    </Svg>
  )
}

export function IconHeadphones({ size = 16, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M12.06 3C7.24 3 4 6.93 4 11.8v1.37A3 3 0 0 1 5 13h3a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H6a4 4 0 0 1-4-4v-6.2C2 6.06 5.91 1 12.06 1 18.23 1 22 6.08 22 11.8V18a4 4 0 0 1-4 4h-2a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3a3 3 0 0 1 1 .17V11.8C20 6.9 16.87 3 12.06 3M20 16a1 1 0 0 0-1-1h-2v5h1a2 2 0 0 0 2-2zM6 20a2 2 0 0 1-2-2v-2.02A1 1 0 0 1 5 15h2v5z"
        clipRule="evenodd"
      />
    </Svg>
  )
}

export function IconCamera({ size = 16, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M9.2 3 7.4 5H4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3.4l-1.8-2zm2.8 5a5 5 0 1 0 0 10 5 5 0 0 0 0-10m3 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0"
        clipRule="evenodd"
      />
    </Svg>
  )
}

export function IconImage({ size = 18, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M4 3h16a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2m0 2v9.6l4.3-4.3 4.2 4.2 2.3-2.3L20 15.4V5zm5 1.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3"
        clipRule="evenodd"
      />
    </Svg>
  )
}

export function IconNote({ size = 18, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path
        fill="currentColor"
        d="M9 3v11.1A3.5 3.5 0 1 0 11 17.5V7.3l8-1.6v7.9a3.5 3.5 0 1 0 2 3.2V2.8z"
      />
    </Svg>
  )
}

export function IconGlobe({ size = 18, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M23 12a11 11 0 1 1-22 0 11 11 0 0 1 22 0m-8.03-1h-3.94a17 17 0 0 0 0 2h3.94c-.13 2.22-.66 4.2-1.32 5.66a8 8 0 0 1-1.14 1.9c-.28.31-.46.4-.51.43a2 2 0 0 1-.5-.44 8 8 0 0 1-1.15-1.89A17 17 0 0 1 9 12q0-1.49.23-2.84a15 15 0 0 1 1.56-4.69q.49-.85.9-1.22.24-.23.31-.24.07.02.32.24.4.37.9 1.22a15 15 0 0 1 1.55 4.7q.14.88.2 1.83m-7.94 0q.05-1.12.23-2.16A17 17 0 0 1 9.04 3.5 9 9 0 0 0 3.05 11zm-3.98 2h3.98c.13 2.5.73 4.77 1.5 6.48q.24.54.5 1.02A9 9 0 0 1 3.05 13m10.93 0c.1 2.22.53 4.03 1.06 5.24a8 8 0 0 0 .92 1.64 9 9 0 0 0 6.97-6.88zm-6.86 0a9 9 0 0 0 6.86 6.9 17 17 0 0 1-1.6 2.6A9 9 0 0 1 3.06 11h4.06"
        clipRule="evenodd"
      />
    </Svg>
  )
}

export function IconCheck({ size = 16, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path fill="currentColor" d="m9.5 17.6 11-11-1.4-1.4-9.6 9.6-4.6-4.6-1.4 1.4z" />
    </Svg>
  )
}
