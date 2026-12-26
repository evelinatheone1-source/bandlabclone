import { cn } from "@/lib/utils"
import { BandLabWordmark } from "./bandlab-wordmark"

const CROP = { left: "-45.8%", top: "-37.8%", width: "180%", height: "180%" } as const

export function SoufleeLogo({
  size = 32,
  className,
  alt = "SoufLee logo",
}: {
  size?: number
  className?: string
  alt?: string
}) {
  return (
    <span
      className={cn("relative inline-block shrink-0 overflow-hidden rounded-full bg-white", className)}
      style={{ width: size, height: size }}
    >
      <img
        src="/souflee-logo.png"
        alt={alt}
        className="absolute max-w-none"
        style={{ ...CROP, objectFit: "cover" }}
        draggable={false}
      />
    </span>
  )
}

/** The SoufLee & BandLab lockup: (cupcake logo) SoufLee & (BandLab mark) BandLab */
export function SoufleeWordmark({
  size = "md",
  className,
  role = "img",
  label = "SoufLee & BandLab",
}: {
  size?: "sm" | "md" | "lg"
  className?: string
  role?: "img" | "presentation"
  label?: string
}) {
  const markSize = size === "lg" ? 44 : size === "md" ? 28 : 22
  const textClass =
    size === "lg" ? "text-[30px]" : size === "md" ? "text-[18px]" : "text-[15px]"
  const bandlabClass = size === "lg" ? "h-8" : size === "md" ? "h-[19px]" : "h-[16px]"

  return (
    <span
      role={role === "img" ? "img" : undefined}
      aria-label={role === "img" ? label : undefined}
      aria-hidden={role === "presentation" ? true : undefined}
      className={cn("inline-flex items-center gap-2 text-current", className)}
    >
      <SoufleeLogo size={markSize} alt={role === "img" ? "" : "SoufLee"} />
      <span className={cn("font-semibold leading-none tracking-[-0.02em]", textClass)}>SoufLee</span>
      <span className={cn("font-medium leading-none text-fg-3", size === "lg" ? "text-[24px]" : "text-[15px]")}>&amp;</span>
      <BandLabWordmark className={cn("w-auto shrink-0", bandlabClass)} />
    </span>
  )
}
