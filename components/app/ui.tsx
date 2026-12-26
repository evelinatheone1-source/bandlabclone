import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import { initialsOf, mediaUrl } from "@/lib/format"

export function Avatar({
  profile,
  size = 40,
  alt,
  className,
}: {
  profile: { display_name: string; avatar_url: string | null }
  size?: number
  alt?: string
  className?: string
}) {
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-panel-2 font-semibold text-fg-2",
        className,
      )}
      style={{ width: size, height: size, fontSize: Math.max(10, Math.round(size * 0.36)) }}
    >
      {profile.avatar_url ? (
        <img
          src={mediaUrl(profile.avatar_url) ?? undefined}
          alt={alt ?? `${profile.display_name} avatar`}
          width={size}
          height={size}
          className="size-full object-cover"
        />
      ) : (
        <span aria-hidden={alt ? undefined : true} role={alt ? "img" : undefined} aria-label={alt}>
          {initialsOf(profile.display_name)}
        </span>
      )}
    </span>
  )
}

export function Equalizer({ playing = true, className }: { playing?: boolean; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("flex h-3.5 items-end gap-[2px]", className)}>
      {[0, 1, 2].map((bar) => (
        <span
          key={bar}
          className={cn("w-[2.5px] rounded-full bg-current", playing ? "app-eq-bar h-full" : "h-1")}
          style={playing ? { animationDelay: `${bar * 0.17}s` } : undefined}
        />
      ))}
    </span>
  )
}

export function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-panel px-2.5 py-1 text-[12px] font-medium leading-4 text-fg-2",
        className,
      )}
    >
      {children}
    </span>
  )
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn("rounded-2xl border border-line bg-ink p-5", className)}>{children}</section>
}

export function CardTitle({ children, action, className }: { children: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("mb-3 flex items-center justify-between gap-3", className)}>
      <h2 className="text-[15px] font-semibold leading-5 text-fg">{children}</h2>
      {action}
    </div>
  )
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode
  title: string
  description?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-line-2 px-6 py-10 text-center",
        className,
      )}
    >
      {icon ? <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-panel text-fg-2">{icon}</div> : null}
      <p className="text-[15px] font-semibold text-fg">{title}</p>
      {description ? <p className="mt-1 max-w-[380px] text-[13px] leading-5 text-fg-2">{description}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}
