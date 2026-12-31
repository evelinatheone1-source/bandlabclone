"use client"

import { useCallback, useEffect, useMemo, useRef } from "react"
import { useStudio } from "../studio-context"
import {
  DEFAULT_FX_LIBRARY,
  activePresetOf,
  addChainItem,
  addPresetToLibrary,
  createBlankPreset,
  decodeSharedPreset,
  deletePresetsIn,
  duplicatePresetIn,
  encodeSharedPreset,
  ensureEditablePreset,
  generatePresetFromPrompt,
  refinePresetWithPrompt,
  removeChainItem,
  selectPresetIn,
  setChainParam,
  setPresetBlend,
  toggleChainItem,
  togglePresetFavorite,
  updatePreset,
  updatePresetDetails,
  type FxLibrary,
  type FxPreset,
} from "./fx-presets"

export interface FxShareResult {
  ok: boolean
  url: string
  name: string
}

export interface FxLibraryApi {
  library: FxLibrary
  /** The preset that is active for the selected track. */
  active: FxPreset
  selectPreset: (id: string) => void
  setBlend: (id: string, blend: number, mergeKey?: string) => void
  toggleFavorite: (id: string) => void
  duplicate: (id: string) => FxPreset | null
  create: () => FxPreset
  generate: (prompt: string) => FxPreset
  refine: (id: string, prompt: string) => boolean
  updateDetails: (id: string, details: { name: string; author: string; cover: string }) => void
  remove: (ids: string[]) => void
  startEditing: (id: string) => string
  addEffect: (presetId: string, effectId: string) => string | null
  removeEffect: (presetId: string, itemId: string) => void
  toggleEffect: (presetId: string, itemId: string) => void
  setParam: (presetId: string, itemId: string, key: string, value: number, mergeKey?: string) => void
  share: (id: string) => Promise<FxShareResult | null>
}

/** Reads and writes the FX preset library stored in the project document. */
export function useFxLibrary(): FxLibraryApi {
  const { doc, dispatch, showNotice } = useStudio()
  const library = doc.fx ?? DEFAULT_FX_LIBRARY

  // Slider drags fire faster than React renders, so mutations chain off a ref
  // that always holds the newest library instead of the rendered snapshot.
  const latestRef = useRef(library)
  latestRef.current = library
  const docRef = useRef(doc)
  docRef.current = doc

  const selectedTrack = () => {
    const current = docRef.current
    return current.tracks.find((track) => track.id === current.selectedTrackId) ?? current.tracks[0] ?? null
  }

  // Each track remembers the preset it plays through; clips moved onto it take that sound.
  const trackPreset = (() => {
    const track = doc.tracks.find((item) => item.id === doc.selectedTrackId) ?? doc.tracks[0]
    if (!track?.fxPresetId) return undefined
    return library.presets.find((preset) => preset.id === track.fxPresetId)
  })()

  const apply = useCallback(
    (update: (current: FxLibrary) => FxLibrary, mergeKey?: string): FxLibrary => {
      const current = latestRef.current
      const next = update(current)
      if (next === current) return current
      latestRef.current = next
      dispatch({ type: "SET_FX_LIBRARY", library: next, mergeKey })
      return next
    },
    [dispatch],
  )

  const assignToSelectedTrack = useCallback(
    (presetId: string) => {
      const track = selectedTrack()
      if (!track) return
      docRef.current = {
        ...docRef.current,
        tracks: docRef.current.tracks.map((item) =>
          item.id === track.id ? { ...item, fxPresetId: presetId } : item,
        ),
      }
      dispatch({ type: "SET_TRACK_FX_PRESET", id: track.id, presetId })
    },
    [dispatch],
  )

  const actions = useMemo(
    () => ({
      selectPreset(id: string) {
        apply((current) => selectPresetIn(current, id))
        assignToSelectedTrack(id)
      },
      setBlend(id: string, blend: number, mergeKey?: string) {
        apply((current) => setPresetBlend(current, id, blend), mergeKey)
      },
      toggleFavorite(id: string) {
        const next = apply((current) => togglePresetFavorite(current, id))
        const preset = next.presets.find((item) => item.id === id)
        if (preset) {
          showNotice(
            preset.favorite ? `Added “${preset.name}” to Favorites` : `Removed “${preset.name}” from Favorites`,
          )
        }
      },
      duplicate(id: string): FxPreset | null {
        const result = duplicatePresetIn(latestRef.current, id)
        if (!result) return null
        apply(() => result.library)
        showNotice(`Duplicated as “${result.copy.name}”`)
        return result.copy
      },
      create(): FxPreset {
        const preset = createBlankPreset()
        apply((current) => addPresetToLibrary(current, preset))
        assignToSelectedTrack(preset.id)
        showNotice("New preset created. Add effects to build your chain.")
        return preset
      },
      generate(prompt: string): FxPreset {
        const preset = generatePresetFromPrompt(prompt)
        apply((current) => addPresetToLibrary(current, preset))
        assignToSelectedTrack(preset.id)
        showNotice(`Generated “${preset.name}” and saved it to My Presets`)
        return preset
      },
      refine(id: string, prompt: string): boolean {
        let changed = false
        apply((current) =>
          updatePreset(current, id, (preset) => {
            const refined = refinePresetWithPrompt(preset, prompt)
            if (refined !== preset) changed = true
            return refined
          }),
        )
        const name = latestRef.current.presets.find((preset) => preset.id === id)?.name ?? "Preset"
        showNotice(changed ? `Refined “${name}” from your prompt` : `Your prompt did not change “${name}”`)
        return changed
      },
      updateDetails(id: string, details: { name: string; author: string; cover: string }) {
        apply((current) => updatePresetDetails(current, id, details))
        showNotice("Preset details updated")
      },
      remove(ids: string[]) {
        if (ids.length === 0) return
        apply((current) => deletePresetsIn(current, ids))
        dispatch({ type: "CLEAR_TRACK_FX_PRESETS", presetIds: ids })
        showNotice(ids.length === 1 ? "Preset deleted" : `${ids.length} presets deleted`)
      },
      startEditing(id: string): string {
        let presetId = id
        let copied = false
        apply((current) => {
          const result = ensureEditablePreset(current, id)
          presetId = result.presetId
          copied = result.copied
          return result.library
        })
        // A shared preset was copied so edits stay local: point the selected track at the copy.
        assignToSelectedTrack(presetId)
        if (copied) showNotice("Saved a copy to My Presets before editing")
        return presetId
      },
      addEffect(presetId: string, effectId: string): string | null {
        let itemId: string | null = null
        apply((current) => {
          const result = addChainItem(current, presetId, effectId)
          itemId = result.itemId
          return result.library
        })
        return itemId
      },
      removeEffect(presetId: string, itemId: string) {
        apply((current) => removeChainItem(current, presetId, itemId))
      },
      toggleEffect(presetId: string, itemId: string) {
        apply((current) => toggleChainItem(current, presetId, itemId))
      },
      setParam(presetId: string, itemId: string, key: string, value: number, mergeKey?: string) {
        apply((current) => setChainParam(current, presetId, itemId, key, value), mergeKey)
      },
      async share(id: string): Promise<FxShareResult | null> {
        const preset = latestRef.current.presets.find((item) => item.id === id)
        if (!preset) return null
        const url = `${window.location.origin}/studio?fx=${encodeSharedPreset(preset)}`
        let ok = false
        try {
          await navigator.clipboard.writeText(url)
          ok = true
        } catch {
          ok = false
        }
        if (ok) showNotice(`Link to “${preset.name}” copied`)
        return { ok, url, name: preset.name }
      },
    }),
    [apply, assignToSelectedTrack, dispatch, showNotice],
  )

  // Opening a share link imports the preset once, then cleans the address bar.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const token = params.get("fx")
    if (!token) return
    params.delete("fx")
    const query = params.toString()
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`,
    )
    const shared = decodeSharedPreset(token)
    if (!shared) {
      showNotice("That preset link could not be opened")
      return
    }
    apply((current) => addPresetToLibrary(current, shared))
    showNotice(`Imported “${shared.name}” to My Presets`)
  }, [apply, showNotice])

  return useMemo(
    () => ({
      library,
      active: trackPreset ?? activePresetOf(library),
      ...actions,
    }),
    [library, trackPreset, actions],
  )
}
