"use client"

import { useEffect, useRef } from "react"
import type { AnimationItem } from "lottie-web"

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

    void import("lottie-web/build/player/lottie_light").then(({ default: lottie }) => {
      if (disposed) return
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      animation = lottie.loadAnimation({
        container,
        renderer: "svg",
        loop,
        autoplay: autoplay && !reduceMotion,
        path: src,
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
    })

    return () => {
      disposed = true
      animation?.destroy()
    }
  }, [src, loop, autoplay, fit])

  return <div ref={containerRef} aria-hidden="true" className={className} />
}
