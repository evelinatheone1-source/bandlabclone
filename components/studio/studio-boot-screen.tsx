"use client"

import { useEffect, useState } from "react"
import { BunnifyWordmark } from "@/components/brand/bunnify-wordmark"
import { cn } from "@/lib/utils"
import { LottiePlayer } from "./lottie-player"

/** Running-bunny animation shown while the studio loads its real assets. */
export const BUNNIFY_LOADING_ANIMATION = "/lottie/bunnify-loading.json"

/**
 * Full-screen loading screen for Bunnify Studio. It stays up until the audio engine, AutoPitch processor,
 * FX chains and saved takes are actually loaded, then fades out.
 */
export function StudioBootScreen({
  ready,
  progress,
  label,
  onHidden,
}: {
  ready: boolean
  progress: number
  label: string
  onHidden: () => void
}) {
  const [fading, setFading] = useState(false)

  useEffect(() => {
    if (!ready) return
    const fadeTimer = window.setTimeout(() => setFading(true), 200)
    const hideTimer = window.setTimeout(() => onHidden(), 200 + 520)
    return () => {
      window.clearTimeout(fadeTimer)
      window.clearTimeout(hideTimer)
    }
  }, [ready, onHidden])

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy={!ready}
      className={cn(
        "fixed inset-0 z-[120] flex flex-col items-center justify-center bg-ink px-6 text-fg transition-opacity duration-500",
        fading ? "pointer-events-none opacity-0" : "opacity-100",
      )}
    >
      <LottiePlayer
        src={BUNNIFY_LOADING_ANIMATION}
        className="w-[min(360px,84vw)] invert mix-blend-screen"
      />
      <BunnifyWordmark size="lg" className="mt-3" />
      <p className="mt-3 h-5 text-[13px] leading-5 text-fg-2" aria-hidden="true">
        {ready ? "Ready" : label}
      </p>
      <div className="mt-4 h-1 w-[min(240px,60vw)] overflow-hidden rounded-full bg-elev-2" aria-hidden="true">
        <div
          className="h-full rounded-full bg-brand transition-[width] duration-500 ease-out"
          style={{ width: `${Math.max(6, Math.min(100, progress))}%` }}
        />
      </div>
      <span className="sr-only">{ready ? "Studio ready" : `Loading studio: ${label}`}</span>
    </div>
  )
}
