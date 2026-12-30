"use client"

import { useEffect, useMemo, useState } from "react"
import { AIRWINDOWS_PLUGINS } from "@/src/audio/airwindows/catalog"
import { AIRWINDOWS_DISPLAY_NAMES } from "@/src/audio/airwindows/display-names"
import {
  createAirwindowsInsert,
  renderAirwindowsChain,
  type AirwindowsInsert,
} from "@/src/audio/airwindows/AirwindowsRenderClient"
import { useStudio } from "./studio-context"
import type { Track } from "./studio-state"

function encodeWav(buffer: AudioBuffer): Blob {
  const channels = Math.min(2, buffer.numberOfChannels)
  const frames = buffer.length
  const bytes = new ArrayBuffer(44 + frames * channels * 2)
  const view = new DataView(bytes)
  const write = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i))
  }
  write(0, "RIFF")
  view.setUint32(4, 36 + frames * channels * 2, true)
  write(8, "WAVE")
  write(12, "fmt ")
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, channels, true)
  view.setUint32(24, buffer.sampleRate, true)
  view.setUint32(28, buffer.sampleRate * channels * 2, true)
  view.setUint16(32, channels * 2, true)
  view.setUint16(34, 16, true)
  write(36, "data")
  view.setUint32(40, frames * channels * 2, true)
  let offset = 44
  for (let frame = 0; frame < frames; frame++) {
    for (let channel = 0; channel < channels; channel++) {
      const sample = Math.max(-1, Math.min(1, buffer.getChannelData(channel)[frame]))
      view.setInt16(offset, sample < 0 ? sample * 32768 : sample * 32767, true)
      offset += 2
    }
  }
  return new Blob([bytes], { type: "audio/wav" })
}

export function AirwindowsPanel({ track }: { track: Track }) {
  const { doc, ui, dispatch, getAudio, actions, showNotice, engine } = useStudio()
  const [query, setQuery] = useState("")
  const [selectedPlugin, setSelectedPlugin] = useState("PurestDrive")
  const [rendering, setRendering] = useState(false)
  const [availableIds, setAvailableIds] = useState<Set<string> | null>(null)
  const [runtimeCount, setRuntimeCount] = useState<number | null>(null)
  const chain = track.airwindows ?? []

  useEffect(() => {
    let active = true
    void fetch("/wasm/airwindows-build-info.json", { cache: "force-cache" })
      .then((response) => {
        if (!response.ok) throw new Error("Airwindows runtime registry is unavailable.")
        return response.json()
      })
      .then((metadata: { algorithms?: unknown }) => {
        if (!active || !Array.isArray(metadata.algorithms)) return
        const ids = metadata.algorithms.filter((item): item is string => typeof item === "string")
        setAvailableIds(new Set(ids))
        setRuntimeCount(ids.length)
      })
      .catch(() => {
        if (active) showNotice("Could not verify the Airwindows runtime registry. Plug-ins will be checked when loaded.")
      })
    return () => { active = false }
  }, [showNotice])

  const availablePlugins = useMemo(
    () => AIRWINDOWS_PLUGINS.filter((plugin) => availableIds === null || availableIds.has(plugin.id)),
    [availableIds],
  )
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return availablePlugins.filter((plugin) =>
      !q || plugin.id.toLowerCase().includes(q) || (AIRWINDOWS_DISPLAY_NAMES[plugin.id] ?? "").toLowerCase().includes(q) || plugin.description.toLowerCase().includes(q),
    ).slice(0, 60)
  }, [query, availablePlugins])

  useEffect(() => {
    if (availableIds && !availableIds.has(selectedPlugin) && availablePlugins.length) {
      setSelectedPlugin(availablePlugins[0].id)
    }
  }, [availableIds, availablePlugins, selectedPlugin])
  const selectedRegion = track.regions.find((region) => region.id === ui.selectedRegionId) ?? null

  const updateChain = (next: AirwindowsInsert[], mergeKey?: string) => {
    dispatch({ type: "SET_TRACK_AIRWINDOWS", id: track.id, chain: next, mergeKey })
  }

  const addEffect = () => {
    const definition = availablePlugins.find((plugin) => plugin.id === selectedPlugin)
    if (!definition) return
    updateChain([...chain, createAirwindowsInsert(definition)])
  }

  const renderSelected = async () => {
    if (!selectedRegion?.bufferId) {
      showNotice("Select an audio region with an available source buffer first.")
      return
    }
    const asset = getAudio().assets.get(selectedRegion.bufferId)
    if (!asset) {
      showNotice("The selected audio is not loaded on this device yet.")
      return
    }
    const startFrame = Math.max(0, Math.floor((selectedRegion.start * 60 / doc.bpm) * asset.buffer.sampleRate))
    const endFrame = Math.min(asset.buffer.length, Math.ceil(((selectedRegion.start + selectedRegion.length) * 60 / doc.bpm) * asset.buffer.sampleRate))
    if (endFrame <= startFrame) {
      showNotice("The selected region has no audio frames to render.")
      return
    }
    const channels = Math.min(2, asset.buffer.numberOfChannels)
    const source = new AudioBuffer({
      length: endFrame - startFrame,
      numberOfChannels: channels,
      sampleRate: asset.buffer.sampleRate,
    })
    for (let channel = 0; channel < channels; channel++) {
      source.copyToChannel(asset.buffer.getChannelData(channel).slice(startFrame, endFrame), channel)
    }
    setRendering(true)
    try {
      const result = await renderAirwindowsChain(source, chain)
      const name = `${track.name || "Track"} - Airwindows.wav`
      await actions.importFiles([new File([encodeWav(result.buffer)], name, { type: "audio/wav" })], selectedRegion.start)
      showNotice(`Rendered a separate copy with ${chain.filter((item) => item.enabled).length} Airwindows effect(s). Original region preserved.`)
    } catch (error) {
      showNotice(error instanceof Error ? `Airwindows render failed: ${error.message}` : "Airwindows render failed.")
    } finally {
      setRendering(false)
    }
  }

  return (
    <div className="flex h-full min-h-0 w-full max-w-[762px] flex-col overflow-hidden rounded-lg border border-[rgba(126,137,153,0.2)] bg-panel">
      <div className="flex h-10 shrink-0 items-center justify-between border-b border-line px-3">
        <div className="min-w-0">
          <span className="text-[14px] font-medium text-fg">Airwindows</span>
          <span className="ml-2 text-[11px] text-fg-3">{runtimeCount === null ? "Checking WASM registry…" : runtimeCount + " runnable processors · MIT-only WASM"}</span>
        </div>
        <button type="button" onClick={() => void renderSelected()} disabled={rendering || chain.every((item) => !item.enabled)} className="rounded-md bg-accent px-3 py-1.5 text-[12px] font-medium text-white disabled:opacity-40">
          {rendering ? "Rendering…" : "Render copy"}
        </button>
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-[minmax(180px,0.9fr)_minmax(240px,1.1fr)] gap-3 p-3">
        <div className="flex min-h-0 flex-col gap-2">
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={"Search " + (runtimeCount ?? AIRWINDOWS_PLUGINS.length) + " effects…"} aria-label="Search Airwindows effects" className="h-8 shrink-0 rounded-md bg-elev px-2 text-[12px] text-fg outline-none placeholder:text-fg-3" />
          <select value={selectedPlugin} onChange={(event) => setSelectedPlugin(event.target.value)} aria-label="Choose Airwindows effect" className="h-8 shrink-0 rounded-md bg-elev px-2 text-[12px] text-fg">
            {filtered.map((plugin) => <option key={plugin.id} value={plugin.id}>{AIRWINDOWS_DISPLAY_NAMES[plugin.id] ?? plugin.id}</option>)}
          </select>
          <p className="line-clamp-2 min-h-8 text-[11px] leading-4 text-fg-3">{availablePlugins.find((plugin) => plugin.id === selectedPlugin)?.description}</p>
          <button type="button" onClick={() => { addEffect(); if (ui.playing) showNotice("New Airwindows inserts are loaded when playback starts again."); }} className="h-8 shrink-0 rounded-md border border-line bg-elev text-[12px] font-medium text-fg hover:bg-elev-2">+ Add effect</button>
          <span className="text-[10px] text-fg-4">{filtered.length} shown · {runtimeCount ?? AIRWINDOWS_PLUGINS.length} runnable</span>
        </div>
        <div className="min-h-0 overflow-y-auto pr-1">
          {chain.length === 0 ? (
            <div className="flex h-full items-center justify-center text-center text-[12px] text-fg-3">Add an effect to build this track’s insert chain.</div>
          ) : (
            <div className="flex flex-col gap-2">
              {chain.map((insert, index) => {
                const definition = AIRWINDOWS_PLUGINS.find((plugin) => plugin.id === insert.pluginId)
                if (!definition) return null
                return (
                  <section key={insert.id} className="rounded-md border border-line bg-elev p-2">
                    <div className="flex items-center gap-2">
                      <input type="checkbox" checked={insert.enabled} onChange={(event) => { const enabled = event.target.checked; updateChain(chain.map((item) => item.id === insert.id ? { ...item, enabled } : item)); getAudio().setTrackAirwindowsEnabled(track.id, insert.id, enabled); engine.setLiveAirwindowsEnabled(insert.id, enabled); }} aria-label={`Enable ${insert.pluginId}`} />
                      <span className="min-w-0 flex-1 truncate text-[12px] font-medium text-fg">{index + 1}. {AIRWINDOWS_DISPLAY_NAMES[insert.pluginId] ?? insert.pluginId}</span>
                      <button type="button" onClick={() => { updateChain(chain.filter((item) => item.id !== insert.id)); if (ui.playing) showNotice("Removed Airwindows inserts are cleared when playback starts again."); }} aria-label={`Remove ${insert.pluginId}`} className="px-1 text-[12px] text-fg-3 hover:text-fg">×</button>
                    </div>
                    {definition.parameters.length ? (
                      <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2">
                        {definition.parameters.map((parameter) => (
                          <label key={parameter.id} className="min-w-0 text-[10px] text-fg-3">
                            <span className="flex justify-between gap-1"><span className="truncate">{parameter.id}</span><span className="tabular-nums">{(insert.parameters[parameter.id] ?? parameter.default).toFixed(2)}</span></span>
                            <input type="range" min="0" max="1" step="0.001" value={insert.parameters[parameter.id] ?? parameter.default} onChange={(event) => { const value = Number(event.target.value); updateChain(chain.map((item) => item.id === insert.id ? { ...item, parameters: { ...item.parameters, [parameter.id]: value } } : item), `airwindows-${track.id}-${insert.id}-${parameter.id}`); getAudio().setTrackAirwindowsParameter(track.id, insert.id, parameter.id, value); engine.setLiveAirwindowsParameter(insert.id, parameter.id, value); }} onPointerUp={() => dispatch({ type: "END_MERGE" })} className="w-full accent-[var(--accent)]" />
                          </label>
                        ))}
                      </div>
                    ) : <p className="mt-1 text-[10px] text-fg-4">No user parameters</p>}
                  </section>
                )
              })}
            </div>
          )}
        </div>
      </div>
      <div className="shrink-0 border-t border-line px-3 py-1.5 text-[10px] text-fg-4">Offline rendering uses the same local WASM DSP as realtime · source region remains unchanged</div>
    </div>
  )
}
