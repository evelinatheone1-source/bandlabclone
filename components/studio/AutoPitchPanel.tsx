"use client"

import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react"
import { cn } from "@/lib/utils"
import { midiNoteLabel, VOCAL_RANGES } from "@/src/audio/autopitch/scaleUtils"
import { buildProcessorSettings } from "@/src/audio/autopitch/AutoPitchEngine"
import { renderAutoPitchOffline } from "@/src/audio/autopitch/offline/OfflineAutoPitchRenderer"
import { createPitchCorrectionTrack } from "@/src/audio/autopitch/PitchContourAnalyzer"
import { analyzeAudioBufferOffThread } from "@/src/audio/autopitch/PitchContourWorkerClient"
import { computePeaks, persistAudioAsset } from "./studio-audio"
import {
  AUTOPITCH_GAIN_MAX,
  AUTOPITCH_GAIN_MIN,
  AUTOPITCH_TUNING_MAX,
  AUTOPITCH_TUNING_MIN,
  type AutoPitchSettings,
  type AutoPitchSnapshot,
  type AutoPitchVocalRange,
} from "@/src/audio/autopitch/types"
import { SegmentedControl } from "./official"
import { useStudio } from "./studio-context"
import { Knob, Switch } from "./ui"
import { clamp } from "./studio-state"

function Meter({ label, db }: { label: string; db: number }) {
  const value = Number.isFinite(db) ? Math.max(-60, Math.min(0, db)) : -60
  const percent = ((value + 60) / 60) * 100
  return (
    <div>
      <div className="flex items-center justify-between text-[11px] leading-4 text-fg-2 tabular">
        <span>{label}</span>
        <span>{db <= -99 ? "−∞ dB" : `${Math.round(db)} dB`}</span>
      </div>
      <div
        className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-elev-2"
        role="meter"
        aria-label={`${label} level`}
        aria-valuemin={-60}
        aria-valuemax={0}
        aria-valuenow={Math.round(value)}
      >
        <div
          className="h-full rounded-full bg-accent transition-[width] duration-75"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  )
}

function AmountDial({
  value,
  onChange,
  onCommit,
}: {
  value: number
  onChange: (value: number) => void
  onCommit: () => void
}) {
  const dragRef = useRef<{ startY: number; startValue: number } | null>(null)
  const tickCount = 40
  const angleRad = ((-135 + (value / 100) * 270) * Math.PI) / 180

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div
        role="slider"
        tabIndex={0}
        aria-label="AutoPitch Amount"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        aria-valuetext={`${value}%`}
        className="relative size-[116px] touch-none select-none"
        style={{ cursor: "ns-resize" }}
        onPointerDown={(event: ReactPointerEvent<HTMLDivElement>) => {
          event.preventDefault()
          event.currentTarget.setPointerCapture(event.pointerId)
          dragRef.current = { startY: event.clientY, startValue: value }
        }}
        onPointerMove={(event) => {
          const drag = dragRef.current
          if (!drag) return
          const delta = ((drag.startY - event.clientY) / 140) * 100
          onChange(Math.round(clamp(drag.startValue + delta, 0, 100)))
        }}
        onPointerUp={(event) => {
          if (!dragRef.current) return
          dragRef.current = null
          if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId)
          }
          onCommit()
        }}
        onPointerCancel={() => {
          if (dragRef.current) {
            dragRef.current = null
            onCommit()
          }
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowUp" || event.key === "ArrowRight") {
            event.preventDefault()
            onChange(Math.min(100, value + 5))
            onCommit()
          } else if (event.key === "ArrowDown" || event.key === "ArrowLeft") {
            event.preventDefault()
            onChange(Math.max(0, value - 5))
            onCommit()
          }
        }}
      >
        <svg viewBox="0 0 140 140" className="size-full" aria-hidden="true">
          <circle cx="70" cy="70" r="55" fill="#0e1012" />
          {Array.from({ length: tickCount + 1 }, (_, index) => {
            const a = ((-135 + (index / tickCount) * 270) * Math.PI) / 180
            const sin = Math.sin(a)
            const cos = Math.cos(a)
            return (
              <line
                key={index}
                x1={Number((70 + sin * 59).toFixed(2))}
                y1={Number((70 - cos * 59).toFixed(2))}
                x2={Number((70 + sin * 66).toFixed(2))}
                y2={Number((70 - cos * 66).toFixed(2))}
                stroke="currentColor"
                strokeWidth={1.5}
                strokeLinecap="round"
                className="text-fg-3"
              />
            )
          })}
          <line
            x1={Number((70 + Math.sin(angleRad) * 32).toFixed(2))}
            y1={Number((70 - Math.cos(angleRad) * 32).toFixed(2))}
            x2={Number((70 + Math.sin(angleRad) * 49).toFixed(2))}
            y2={Number((70 - Math.cos(angleRad) * 49).toFixed(2))}
            stroke="#ffffff"
            strokeWidth={2}
            strokeLinecap="round"
          />
        </svg>
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center pt-1 text-[16px] font-medium text-fg tabular">
          {Math.round(value)}%
        </span>
      </div>
      <span className="text-[12px] leading-4 text-fg-2">Amount</span>
    </div>
  )
}

export function AutoPitchPanel({
  settings,
  snapshot,
}: {
  settings: AutoPitchSettings
  snapshot: AutoPitchSnapshot
}) {
  const { doc, dispatch, ui, updateUi, getAudio, showNotice, userId } = useStudio()
  const [renderingCopy, setRenderingCopy] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)
  const [analysisSummary, setAnalysisSummary] = useState<string | null>(null)
  const track =
    doc.tracks.find((candidate) => candidate.id === doc.selectedTrackId) ?? doc.tracks[0]
  const status = snapshot.status
  const inputDb = snapshot.micActive || snapshot.processing ? (status?.inputPeakDb ?? -100) : -100
  const outputDb = snapshot.micActive || snapshot.processing ? (status?.outputPeakDb ?? -100) : -100

  if (!track) return null

  const patch = (value: Partial<AutoPitchSettings>, mergeKey?: string) =>
    dispatch({ type: "SET_TRACK_AUTOPITCH", id: track.id, patch: value, mergeKey })

  const cents = status?.cents
  const stageText =
    status?.voiced && cents !== null && cents !== undefined
      ? `${cents > 0 ? "+" : ""}${Math.round(cents)} cents`
      : "No voice detected"
  const selectedRegion =
    track.regions.find((region) => region.id === ui.selectedRegionId) ?? track.regions[0] ?? null

  const analyzeSelectedVocal = async () => {
    if (analyzing || !selectedRegion?.bufferId) return
    const sourceAsset = getAudio().assets.get(selectedRegion.bufferId)
    if (!sourceAsset) {
      showNotice("This region audio is not loaded in this session. Import the vocal again to analyze it.")
      return
    }

    setAnalyzing(true)
    try {
      const processorSettings = buildProcessorSettings(settings, doc.keyRoot, doc.scale)
      const contour = await analyzeAudioBufferOffThread(sourceAsset.buffer, processorSettings.scalePitchClasses, {
        tuningHz: processorSettings.tuningHz,
        minFrequency: processorSettings.minFrequency,
        maxFrequency: processorSettings.maxFrequency,
      })
      const noteCount = contour.notes.length
      const correctedCount = contour.notes.filter((note) => Math.abs(note.deviationCents) >= 8).length
      setAnalysisSummary(
        noteCount === 0
          ? "No stable vocal notes detected. Try a clearer/louder vocal take."
          : String(noteCount) + " note regions · " + String(correctedCount) + " outside the 8-cent tolerance",
      )
      showNotice(noteCount === 0 ? "Analysis finished: no stable vocal notes detected." : "Vocal analysis finished: " + noteCount + " note regions found.")
    } catch (error) {
      showNotice(error instanceof Error ? "Vocal analysis failed: " + error.message : "Vocal analysis failed.")
    } finally {
      setAnalyzing(false)
    }
  }

  const renderTunedCopy = async () => {
    if (renderingCopy || !selectedRegion?.bufferId) return
    const audio = getAudio()
    const sourceAsset = audio.assets.get(selectedRegion.bufferId)
    if (!sourceAsset) {
      showNotice("This region's audio is not loaded in this session. Import the vocal again to render it.")
      return
    }

    setRenderingCopy(true)
    try {
      const processorSettings = buildProcessorSettings(settings, doc.keyRoot, doc.scale)
      const contour = await analyzeAudioBufferOffThread(sourceAsset.buffer, processorSettings.scalePitchClasses, {
        tuningHz: processorSettings.tuningHz,
        minFrequency: processorSettings.minFrequency,
        maxFrequency: processorSettings.maxFrequency,
      })
      const analysisTrack = contour.notes.length > 0 ? createPitchCorrectionTrack(contour) : undefined
      const result = await renderAutoPitchOffline(sourceAsset.buffer, processorSettings, analysisTrack)
      const bufferId = `buf-tuned-${crypto.randomUUID()}`
      await persistAudioAsset(userId, bufferId, result.buffer)
      const tunedRegionId = `region-tuned-${crypto.randomUUID()}`
      const tunedTrackId = `track-tuned-${crypto.randomUUID()}`
      audio.assets.set(bufferId, {
        buffer: result.buffer,
        peaks: computePeaks(result.buffer),
        duration: result.buffer.duration,
      })

      const tunedRegion = {
        ...selectedRegion,
        id: tunedRegionId,
        name: selectedRegion.name ? `${selectedRegion.name} (Tuned)` : "Tuned",
        bufferId,
      }
      dispatch({ type: "ADD_TRACK", id: tunedTrackId, kind: track.kind })
      dispatch({ type: "SET_TRACK_NAME", id: tunedTrackId, name: `${track.name || "Vocal"} (Tuned)` })
      dispatch({ type: "ADD_REGION", trackId: tunedTrackId, region: tunedRegion })
      updateUi({
        assetsVersion: ui.assetsVersion + 1,
        selectedRegionId: tunedRegionId,
      })
      showNotice(`Created a separate tuned copy from ${contour.notes.length} analysed note regions. Original track preserved. (${result.latencyFrames} frames latency-compensated.)`)
    } catch (error) {
      showNotice(error instanceof Error ? `Offline AutoPitch failed: ${error.message}` : "Offline AutoPitch failed.")
    } finally {
      setRenderingCopy(false)
    }
  }

  return (
    <div className="flex min-h-0 flex-1 items-stretch gap-5 px-5 pb-5 pt-4">
      <div className="flex w-[186px] shrink-0 flex-col justify-between border-r border-line pr-4">
        <div>
          <div className="flex items-end gap-2.5">
            <div>
              <span className="block text-[11px] leading-4 text-fg-3">Detected</span>
              <span className="block text-[26px] font-medium leading-7 text-fg tabular">
                {midiNoteLabel(status?.detectedMidi)}
              </span>
            </div>
            <span className="pb-1 text-[14px] text-fg-3" aria-hidden="true">
              →
            </span>
            <div>
              <span className="block text-[11px] leading-4 text-fg-3">Target</span>
              <span className="block text-[26px] font-medium leading-7 text-accent tabular">
                {midiNoteLabel(status?.targetMidi)}
              </span>
            </div>
          </div>
          <span
            className={cn(
              "mt-0.5 block text-[11px] leading-4 tabular",
              status?.voiced ? "text-fg-2" : "text-fg-3",
            )}
          >
            {stageText}
          </span>
          <div className="mt-2">
            <div className="flex items-center justify-between text-[10px] leading-4 text-fg-3">
              <span>Pitch tracking</span>
              <span className="tabular">{Math.round((status?.confidence ?? 0) * 100)}%</span>
            </div>
            <div
              className="mt-0.5 h-1 w-full overflow-hidden rounded-full bg-elev-2"
              role="meter"
              aria-label="Pitch tracking confidence"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round((status?.confidence ?? 0) * 100)}
            >
              <div
                className="h-full rounded-full bg-accent transition-[width] duration-75"
                style={{ width: `${Math.round((status?.confidence ?? 0) * 100)}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Meter label="Input" db={inputDb} />
          <Meter label="Output" db={outputDb} />
        </div>

        <div>
          <span className="block text-[11px] leading-4 text-fg-3">Vocal range</span>
          <SegmentedControl
            ariaLabel="Vocal range"
            className="segmented-control-with-equal-item-width mt-1 w-full"
            value={settings.vocalRange}
            onChange={(range) => patch({ vocalRange: range as AutoPitchVocalRange })}
            options={(["low", "mid", "high"] as AutoPitchVocalRange[]).map((range) => ({
              id: range,
              label: VOCAL_RANGES[range].label,
              title: `${VOCAL_RANGES[range].min}–${VOCAL_RANGES[range].max} Hz`,
            }))}
          />
          <button
            type="button"
            onClick={() => void analyzeSelectedVocal()}
            disabled={analyzing || !selectedRegion?.bufferId}
            className="mt-3 w-full rounded-md border border-line bg-elev-1 px-2.5 py-2 text-[11px] font-medium text-fg transition-colors hover:bg-elev-2 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {analyzing ? "Analyzing…" : "Analyze vocal"}
          </button>
          {analysisSummary ? (
            <span className="mt-1 block text-[10px] leading-4 text-fg-3">{analysisSummary}</span>
          ) : null}
          <button
            type="button"
            onClick={() => void renderTunedCopy()}
            disabled={renderingCopy || !selectedRegion?.bufferId}
            className="mt-3 w-full rounded-md border border-line bg-elev-1 px-2.5 py-2 text-[11px] font-medium text-fg transition-colors hover:bg-elev-2 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {renderingCopy ? "Rendering…" : "Render tuned copy"}
          </button>
          <span className="mt-1 block text-[10px] leading-4 text-fg-3">
            New track in this session. Original stays unchanged.
          </span>
        </div>
      </div>

      <div className="flex w-[128px] shrink-0 flex-col items-center justify-between">
        <AmountDial
          value={settings.amount}
          onChange={(amount) => patch({ amount }, `ap-amount-${track.id}`)}
          onCommit={() => dispatch({ type: "END_MERGE" })}
        />
        <div className="flex w-full items-center justify-between gap-2">
          <span className="text-[12px] leading-4 text-fg-2">Formant</span>
          <Switch
            checked={settings.formantPreserved}
            onChange={(formantPreserved) => patch({ formantPreserved }, `ap-formant-${track.id}`)}
            label="Formant Preservation"
          />
        </div>
        <div className="flex w-full items-center justify-between gap-2">
          <span className="text-[12px] leading-4 text-fg-2">Bypass</span>
          <Switch
            checked={settings.bypass}
            onChange={(bypass) => patch({ bypass })}
            label="Bypass AutoPitch"
          />
        </div>
      </div>

      <div className="grid min-w-0 flex-1 grid-cols-3 content-center justify-items-center gap-x-1 gap-y-2">
        <Knob
          value={settings.speed}
          min={0}
          max={100}
          step={1}
          onChange={(speed) => patch({ speed }, `ap-speed-${track.id}`)}
          onCommit={() => dispatch({ type: "END_MERGE" })}
          format={(value) => `${Math.round(value)}%`}
          label={
            <span className="flex flex-col items-center">
              <span>Speed</span>
              <span className="text-fg-3 tabular">{Math.round(settings.speed)}%</span>
            </span>
          }
          ariaLabel="Pitch correction speed"
        />
        <Knob
          value={settings.humanize}
          min={0}
          max={100}
          step={1}
          onChange={(humanize) => patch({ humanize }, `ap-humanize-${track.id}`)}
          onCommit={() => dispatch({ type: "END_MERGE" })}
          format={(value) => `${Math.round(value)}%`}
          label={
            <span className="flex flex-col items-center">
              <span>Humanize</span>
              <span className="text-fg-3 tabular">{Math.round(settings.humanize)}%</span>
            </span>
          }
          ariaLabel="Humanize"
        />
        <Knob
          value={settings.dryWet}
          min={0}
          max={100}
          step={1}
          onChange={(dryWet) => patch({ dryWet }, `ap-drywet-${track.id}`)}
          onCommit={() => dispatch({ type: "END_MERGE" })}
          format={(value) => `${Math.round(value)}%`}
          label={
            <span className="flex flex-col items-center">
              <span>Dry/Wet</span>
              <span className="text-fg-3 tabular">{Math.round(settings.dryWet)}%</span>
            </span>
          }
          ariaLabel="Dry/Wet mix"
        />
        <Knob
          value={settings.tuningHz}
          min={AUTOPITCH_TUNING_MIN}
          max={AUTOPITCH_TUNING_MAX}
          step={1}
          onChange={(tuningHz) => patch({ tuningHz }, `ap-tuning-${track.id}`)}
          onCommit={() => dispatch({ type: "END_MERGE" })}
          format={(value) => `${Math.round(value)} Hz`}
          label={
            <span className="flex flex-col items-center">
              <span>Tuning</span>
              <span className="text-fg-3 tabular">{Math.round(settings.tuningHz)} Hz</span>
            </span>
          }
          ariaLabel="Reference tuning"
        />
        <Knob
          value={settings.inputGainDb}
          min={AUTOPITCH_GAIN_MIN}
          max={AUTOPITCH_GAIN_MAX}
          step={0.5}
          onChange={(inputGainDb) => patch({ inputGainDb }, `ap-ingain-${track.id}`)}
          onCommit={() => dispatch({ type: "END_MERGE" })}
          format={(value) => `${value > 0 ? "+" : ""}${value.toFixed(1)} dB`}
          label={
            <span className="flex flex-col items-center">
              <span>In gain</span>
              <span className="text-fg-3 tabular">
                {settings.inputGainDb > 0 ? "+" : ""}
                {settings.inputGainDb.toFixed(1)} dB
              </span>
            </span>
          }
          ariaLabel="Input gain"
        />
        <Knob
          value={settings.outputGainDb}
          min={AUTOPITCH_GAIN_MIN}
          max={AUTOPITCH_GAIN_MAX}
          step={0.5}
          onChange={(outputGainDb) => patch({ outputGainDb }, `ap-outgain-${track.id}`)}
          onCommit={() => dispatch({ type: "END_MERGE" })}
          format={(value) => `${value > 0 ? "+" : ""}${value.toFixed(1)} dB`}
          label={
            <span className="flex flex-col items-center">
              <span>Out gain</span>
              <span className="text-fg-3 tabular">
                {settings.outputGainDb > 0 ? "+" : ""}
                {settings.outputGainDb.toFixed(1)} dB
              </span>
            </span>
          }
          ariaLabel="Output gain"
        />
      </div>
    </div>
  )
}
