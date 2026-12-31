"use client"

import { useEffect, useRef } from "react"
import type { AnimationItem } from "lottie-web"

/**
 * Plays a Lottie file from /public. The JSON is fetched here and handed to lottie-web as animation data,
 * so frame images embedded as data URIs are not re-resolved against the file's folder.
 */
export function LottiePlayer({
  src,
  className,
  loop = true,
  autoplay = true,
  fit = "meet",
  onComplete,
}: {
  src: string
  className?: string
  loop?: boolean
  autoplay?: boolean
  fit?: "meet" | "slice"
  onComplete?: () => void
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const onCompleteRef = useRef(onComplete)
  onCompleteRef.current = onComplete

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    let animation: AnimationItem | null = null
    let disposed = false

    const load = async () => {
      const [lottieModule, animationData] = await Promise.all([
        import("lottie-web/build/player/lottie_light"),
        fetch(src).then(async (response) => {
          if (!response.ok) throw new Error(`HTTP ${response.status}`)
          return response.json() as Promise<object>
        }),
      ])
      if (disposed) return
      const lottie = lottieModule.default
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      animation = lottie.loadAnimation({
        container,
        renderer: "svg",
        loop,
        autoplay: autoplay && !reduceMotion,
        animationData,
        rendererSettings: { preserveAspectRatio: `xMidYMid ${fit}`, progressiveLoad: true },
      })
      if (reduceMotion) {
        animation.addEventListener("DOMLoaded", () => animation?.goToAndStop(0, true))
        if (!loop) onCompleteRef.current?.()
        return
      }
      if (!loop) {
        const finish = () => onCompleteRef.current?.()
        animation.addEventListener("complete", finish)
        animation.addEventListener("data_failed", finish)
      }
    }

    void load().catch((error) => {
      console.log("[v0] lottie animation could not load:", src, error instanceof Error ? error.message : error)
    })

    return () => {
      disposed = true
      animation?.destroy()
    }
  }, [src, loop, autoplay, fit])

  return <div ref={containerRef} aria-hidden="true" className={className} />
}
