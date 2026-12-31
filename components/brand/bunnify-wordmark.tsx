import { useId } from "react"
import { cn } from "@/lib/utils"

/** Bunnify mark: a rabbit silhouette whose mouth is a three-bar sound wave. */
export function BunnifyMark({ className }: { className?: string }) {
  const id = `bunnify-mark-${useId().replace(/[^a-zA-Z0-9]/g, "")}`
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
      <defs>
        <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="32" height="32">
          <rect width="32" height="32" fill="#000" />
          <rect x="7" y="1.5" width="6" height="17" rx="3" transform="rotate(-9 10 10)" fill="#fff" />
          <rect x="19" y="1.5" width="6" height="17" rx="3" transform="rotate(9 22 10)" fill="#fff" />
          <path d="M16 10c6.6 0 11 4.4 11 10.2C27 26.4 22.1 30 16 30S5 26.4 5 20.2C5 14.4 9.4 10 16 10Z" fill="#fff" />
          <circle cx="11.4" cy="18.4" r="1.5" fill="#000" />
          <circle cx="20.6" cy="18.4" r="1.5" fill="#000" />
          <rect x="12.8" y="21.8" width="1.7" height="3.6" rx=".85" fill="#000" />
          <rect x="15.65" y="20.2" width="1.7" height="6.8" rx=".85" fill="#000" />
          <rect x="18.5" y="21.8" width="1.7" height="3.6" rx=".85" fill="#000" />
        </mask>
      </defs>
      <rect width="32" height="32" fill="currentColor" mask={`url(#${id})`} />
    </svg>
  )
}

const SIZE = {
  sm: { text: "text-[16px]", mark: "h-[19px] w-[19px]" },
  md: { text: "text-[21px]", mark: "h-[24px] w-[24px]" },
  lg: { text: "text-[30px]", mark: "h-[34px] w-[34px]" },
} as const

/** Bunnify lockup: red rabbit mark plus the wordmark, inheriting the surrounding text colour. */
export function BunnifyWordmark({
  size = "md",
  className,
  markClassName,
}: {
  size?: keyof typeof SIZE
  className?: string
  markClassName?: string
}) {
  const s = SIZE[size]
  return (
    <span
      role="img"
      aria-label="Bunnify"
      className={cn("inline-flex select-none items-center gap-1.5 font-semibold leading-none text-current", s.text, className)}
    >
      <BunnifyMark className={cn("shrink-0 text-brand", s.mark, markClassName)} />
      <span className="tracking-[-0.035em]">Bunnify</span>
    </span>
  )
}
