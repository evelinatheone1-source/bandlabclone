"use client"

import { memo, useEffect, useRef } from "react"

function drawWaveform(
  canvas: HTMLCanvasElement,
  peaks: Float32Array,
  width: number,
  height: number,
  color: string,
) {
  const dpr = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1
  const canvasWidth = Math.max(1, Math.round(width * dpr))
  const canvasHeight = Math.max(1, Math.round(height * dpr))
  if (canvas.width !== canvasWidth) canvas.width = canvasWidth
  if (canvas.height !== canvasHeight) canvas.height = canvasHeight
  const ctx = canvas.getContext("2d")
  if (!ctx) return
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, width, height)
  ctx.fillStyle = color

  const mid = height / 2
  // The thin centre line that runs through quiet passages of every clip.
  ctx.fillRect(0, mid - 0.5, width, 1)
  if (!peaks || peaks.length === 0) return

  const half = mid - 1.4
  const count = Math.max(2, Math.round(width * dpr))
  const stride = peaks.length / count
  const amplitude = new Float32Array(count + 1)
  for (let column = 0; column <= count; column++) {
    let peak: number
    if (stride <= 1) {
      const pos = Math.min(peaks.length - 1, column * stride)
      const low = Math.floor(pos)
      const high = Math.min(peaks.length - 1, low + 1)
      peak = peaks[low] + (peaks[high] - peaks[low]) * (pos - low)
    } else {
      const from = Math.floor(column * stride)
      const to = Math.max(from + 1, Math.min(peaks.length, Math.floor((column + 1) * stride)))
      peak = 0
      for (let i = from; i < to; i++) if (peaks[i] > peak) peak = peaks[i]
    }
    amplitude[column] = Math.min(1, peak)
  }

  const stepX = width / count
  ctx.beginPath()
  ctx.moveTo(0, mid - amplitude[0] * half)
  for (let column = 1; column <= count; column++) {
    ctx.lineTo(column * stepX, mid - amplitude[column] * half)
  }
  for (let column = count; column >= 0; column--) {
    ctx.lineTo(column * stepX, mid + amplitude[column] * half)
  }
  ctx.closePath()
  ctx.fill()
}

export const MobileWaveform = memo(function MobileWaveform({
  peaks,
  width,
  height,
  color,
}: {
  peaks?: Float32Array
  width: number
  height: number
  color: string
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    drawWaveform(canvas, peaks ?? new Float32Array(0), width, height, color)
  }, [color, height, peaks, width])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0"
      style={{ width, height }}
    />
  )
})
