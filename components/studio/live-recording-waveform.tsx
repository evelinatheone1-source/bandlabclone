"use client"

import { useEffect, useRef } from "react"
import WaveSurfer from "wavesurfer.js"
import RecordPlugin from "wavesurfer.js/dist/plugins/record.js"
import TimelinePlugin from "wavesurfer.js/dist/plugins/timeline.js"

export function SavedClipWaveform({
  peaks,
  duration,
  color,
}: {
  peaks: Float32Array
  duration: number
  color: string
}) {
  const waveRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = waveRef.current
    if (!container || !duration) return
    const wavesurfer = WaveSurfer.create({
      container,
      height: 52,
      duration,
      peaks: [peaks],
      waveColor: color,
      progressColor: color,
      cursorWidth: 0,
      barWidth: 2,
      barGap: 2,
      barRadius: 1,
      interact: false,
      normalize: true,
    })
    return () => wavesurfer.destroy()
  }, [color, duration, peaks])

  return <div ref={waveRef} aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-95" />
}

export const WAVEFORM_RECORD_TOGGLE = "studio:waveform-record-toggle"
export const WAVEFORM_RECORD_FINISHED = "studio:waveform-record-finished"
export const WAVEFORM_RECORD_FAILED = "studio:waveform-record-failed"

export function LiveRecordingWaveform({
  trackId,
  selected,
  recording,
  recordingTrackId,
  startPx,
  color,
}: {
  trackId: string
  selected: boolean
  recording: boolean
  recordingTrackId: string | null
  startPx: number
  color: string
}) {
  const waveRef = useRef<HTMLDivElement>(null)
  const timelineRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!selected && recordingTrackId !== trackId) return
    const container = waveRef.current
    const timelineContainer = timelineRef.current
    if (!container || !timelineContainer) return

    const recorder = RecordPlugin.create({
      renderRecordedAudio: false,
      scrollingWaveform: true,
      scrollingWaveformWindow: 18,
      audioBitsPerSecond: 128000,
    })
    const wavesurfer = WaveSurfer.create({
      container,
      height: 54,
      waveColor: color,
      progressColor: color,
      cursorWidth: 0,
      barWidth: 2,
      barGap: 2,
      barRadius: 1,
      interact: false,
      normalize: true,
      plugins: [
        TimelinePlugin.create({
          container: timelineContainer,
          height: 10,
          timeInterval: 2,
          primaryLabelInterval: 8,
          secondaryLabelInterval: 4,
          style: { color: "rgba(255,255,255,.55)", fontSize: "8px" },
        }),
        recorder,
      ],
    })

    const onToggle = (event: Event) => {
      if (container.getBoundingClientRect().width === 0) return
      if ((event as CustomEvent<{ trackId: string }>).detail.trackId !== trackId) return
      if (recorder.isRecording()) {
        recorder.stopRecording()
        return
      }
      void recorder.startRecording().catch((error: unknown) => {
        window.dispatchEvent(
          new CustomEvent(WAVEFORM_RECORD_FAILED, {
            detail: { trackId, message: error instanceof Error ? error.message : "Microphone access was denied." },
          }),
        )
      })
    }

    const onEnd = (blob: Blob) => {
      window.dispatchEvent(new CustomEvent(WAVEFORM_RECORD_FINISHED, { detail: { trackId, blob } }))
    }

    window.addEventListener(WAVEFORM_RECORD_TOGGLE, onToggle)
    recorder.on("record-end", onEnd)
    return () => {
      window.removeEventListener(WAVEFORM_RECORD_TOGGLE, onToggle)
      recorder.un("record-end", onEnd)
      wavesurfer.destroy()
    }
  }, [color, recordingTrackId, selected, trackId])

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-2 overflow-hidden rounded-md border-t-2 transition-opacity duration-100"
      style={{
        left: startPx,
        right: 0,
        backgroundColor: `${color}42`,
        borderTopColor: color,
        opacity: recording && recordingTrackId === trackId ? 1 : 0,
      }}
    >
      <div ref={timelineRef} className="absolute inset-x-1 top-0 h-[10px] opacity-70" />
      <div ref={waveRef} className="absolute inset-x-1 bottom-0 top-[10px] overflow-hidden" />
    </div>
  )
}
