"use client"

import { useRouter } from "next/navigation"
import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ChangeEvent,
} from "react"
import { Snowfall } from "@/components/christmas/christmas-scene"
import { publishStudioTrack, saveStudioProject } from "@/lib/actions"
import { createClient } from "@/lib/supabase/client"
import { StudioContext, type StudioActions, type StudioContextValue, type UiState } from "./studio-context"
import {
  BEATS_PER_BAR,
  createInitialState,
  formatBarsBeats,
  formatTime,
  studioReducer,
  type StudioDoc,
  type Track,
} from "./studio-state"
import { StudioAudio, renderMixdown } from "./studio-audio"
import { StudioHeader } from "./header"
import { TrackHeaderColumn } from "./track-headers"
import { Timeline } from "./timeline"
import { BottomPanel } from "./bottom-panel"
import { StudioFooter } from "./footer"
import { SidePanel } from "./side-panel"
import { ShortcutsFlyout } from "./shortcuts-flyout"

const INITIAL_UI: UiState = {
  playing: false,
  recording: false,
  panelOpen: true,
  bottomTab: "autopitch",
  sideTab: null,
  shortcutsOpen: false,
  autoPitchOn: false,
  autoPitchPreset: "classic",
  autoPitchIntensity: 100,
  monitoring: false,
  regionNameActive: true,
  saving: false,
  timeMode: "time",
  assetsVersion: 0,
  automationVisible: false,
  stretchMode: false,
  musicalTyping: false,
  selectedRegionId: null,
  screenRecording: false,
  dropActive: false,
}

let idSequence = 0
function nextId(prefix: string): string {
  idSequence += 1
  return `${prefix}-${Date.now().toString(36)}-${idSequence.toString(36)}`
}

const EMPTY_TRACK: Omit<Track, "id" | "name"> = {
  kind: "audio",
  muted: false,
  solo: false,
  volumeDb: 0,
  pan: 0,
  reverb: 0,
  collapsed: false,
  regions: [],
}

export function Studio({
  userId,
  initialDoc = null,
  savedLabel: initialSavedLabel = "Not saved yet",
}: {
  userId: string
  initialDoc?: StudioDoc | null
  savedLabel?: string
}) {
  const router = useRouter()
  const [state, dispatch] = useReducer(studioReducer, initialDoc ?? undefined, createInitialState)
  const doc = state.doc
  const [ui, setUiState] = useState<UiState>(INITIAL_UI)
  const [savedJson, setSavedJson] = useState(() => JSON.stringify(state.doc))
  const [savedLabel, setSavedLabel] = useState(initialSavedLabel)
  const [notice, setNotice] = useState<string | null>(null)
  const noticeTimerRef = useRef<number | null>(null)

  const showNotice = useCallback((message: string | null) => {
    setNotice(message)
    if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current)
    noticeTimerRef.current = null
    if (message) {
      noticeTimerRef.current = window.setTimeout(() => {
        noticeTimerRef.current = null
        setNotice(null)
      }, 5000)
    }
  }, [])

  const updateUi = useCallback((patch: Partial<UiState>) => {
    setUiState((prev) => ({ ...prev, ...patch }))
  }, [])

  const audioRef = useRef<StudioAudio | null>(null)
  const getAudio = useCallback((): StudioAudio => {
    if (!audioRef.current) audioRef.current = new StudioAudio()
    return audioRef.current
  }, [])

  const playheadElRef = useRef<HTMLDivElement | null>(null)
  const timeDisplayElRef = useRef<HTMLSpanElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const playheadRef = useRef(doc.playhead)
  const playingRef = useRef(false)
  const recordingRef = useRef(false)
  const anchorRef = useRef({ wall: 0, beats: 0 })
  const nextClickRef = useRef(0)
  const rafRef = useRef<number | null>(null)

  const docRef = useRef(doc)
  docRef.current = doc
  const uiRef = useRef(ui)
  uiRef.current = ui

  const paint = useCallback(() => {
    const current = docRef.current
    const beats = playheadRef.current
    const el = playheadElRef.current
    if (el) el.style.transform = `translate3d(${beats * current.pxPerBeat}px, 0, 0)`
    const span = timeDisplayElRef.current
    if (span) {
      const seconds = (beats * 60) / current.bpm
      span.textContent =
        uiRef.current.timeMode === "time" ? formatTime(seconds) : formatBarsBeats(beats)
    }
  }, [])

  const anchorAudio = useCallback(
    (beats: number) => {
      anchorRef.current = { wall: performance.now() / 1000, beats }
      nextClickRef.current = Math.ceil(beats - 1e-6)
      getAudio().startPlayback(docRef.current, beats)
    },
    [getAudio],
  )

  const pauseTransport = useCallback(() => {
    if (!playingRef.current) return
    playingRef.current = false
    recordingRef.current = false
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    getAudio().stop()
    dispatch({ type: "SET_PLAYHEAD", beats: playheadRef.current })
    setUiState((prev) => ({ ...prev, playing: false, recording: false }))
  }, [getAudio])

  const tick = useCallback(() => {
    if (!playingRef.current) return
    const current = docRef.current
    const now = performance.now() / 1000
    let beats = anchorRef.current.beats + (now - anchorRef.current.wall) * (current.bpm / 60)
    let restarted = false

    const cycleLength = current.cycleEnd - current.cycleStart
    if (current.cycle && cycleLength > 0 && beats >= current.cycleEnd) {
      beats = current.cycleStart + ((beats - current.cycleStart) % cycleLength)
      restarted = true
    }

    const projectEnd = current.projectBars * BEATS_PER_BAR
    if (beats >= projectEnd) {
      playheadRef.current = projectEnd
      paint()
      pauseTransport()
      return
    }

    playheadRef.current = beats
    if (restarted) anchorAudio(beats)

    if (current.metronome) {
      while (nextClickRef.current <= beats + 1e-4) {
        getAudio().click(Math.round(nextClickRef.current) % BEATS_PER_BAR === 0)
        nextClickRef.current += 1
      }
    } else {
      nextClickRef.current = Math.max(nextClickRef.current, Math.ceil(beats + 1e-4))
    }

    paint()
    rafRef.current = requestAnimationFrame(tick)
  }, [anchorAudio, getAudio, paint, pauseTransport])

  const startTransport = useCallback(
    (fromBeats: number) => {
      playingRef.current = true
      playheadRef.current = fromBeats
      anchorAudio(fromBeats)
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
      rafRef.current = requestAnimationFrame(tick)
      setUiState((prev) => ({ ...prev, playing: true }))
    },
    [anchorAudio, tick],
  )

  const seek = useCallback(
    (beats: number, options?: { snap?: boolean }) => {
      const current = docRef.current
      const snapped = options?.snap ? Math.round(beats * 4) / 4 : beats
      const clamped = Math.max(0, Math.min(current.projectBars * BEATS_PER_BAR, snapped))
      playheadRef.current = clamped
      dispatch({ type: "SET_PLAYHEAD", beats: clamped })
      if (playingRef.current) anchorAudio(clamped)
      paint()
    },
    [anchorAudio, paint],
  )

  const nudgePlayhead = useCallback(
    (deltaBeats: number) => {
      seek(playheadRef.current + deltaBeats)
    },
    [seek],
  )

  const togglePlay = useCallback(() => {
    if (playingRef.current) {
      pauseTransport()
      return
    }
    const current = docRef.current
    let from = playheadRef.current
    if (current.cycle && (from < current.cycleStart || from >= current.cycleEnd)) {
      from = current.cycleStart
    }
    startTransport(from)
  }, [pauseTransport, startTransport])

  const stop = useCallback(() => {
    pauseTransport()
  }, [pauseTransport])

  const jumpToStart = useCallback(() => {
    if (playingRef.current) pauseTransport()
    seek(0)
  }, [pauseTransport, seek])

  const toggleRecord = useCallback(() => {
    if (recordingRef.current) {
      recordingRef.current = false
      pauseTransport()
      return
    }
    recordingRef.current = true
    if (!playingRef.current) startTransport(playheadRef.current)
    setUiState((prev) => ({ ...prev, recording: true }))
  }, [pauseTransport, startTransport])

  const undo = useCallback(() => {
    dispatch({ type: "UNDO" })
  }, [])
  const redo = useCallback(() => {
    dispatch({ type: "REDO" })
  }, [])

  const save = useCallback(
    (publish?: boolean) => {
      if (uiRef.current.saving) return
      updateUi({ saving: true })
      void (async () => {
        try {
          const currentDoc = docRef.current
          if (publish) {
            const rendered = await renderMixdown(currentDoc, getAudio().assets)
            if (!rendered) {
              showNotice("Import audio onto the timeline before publishing.")
              return
            }
            const audioPath = `${userId}/tracks/${crypto.randomUUID()}.wav`
            const supabase = createClient()
            const { error: uploadError } = await supabase.storage
              .from("media")
              .upload(audioPath, rendered.blob, { contentType: "audio/wav", upsert: false })
            if (uploadError) {
              console.log("[v0] studio mixdown upload failed:", uploadError.message)
              showNotice("Could not upload the mixdown. Try again.")
              return
            }
            const result = await publishStudioTrack({
              title: currentDoc.name,
              audioPath,
              durationSeconds: rendered.duration,
            })
            if (!result.ok) {
              showNotice(result.error ?? "Could not publish your track.")
              return
            }
            showNotice(`Published "${currentDoc.name}" to your Library.`)
            router.refresh()
          }

          const result = await saveStudioProject({ name: currentDoc.name, doc: currentDoc })
          if (result.ok) {
            setSavedJson(JSON.stringify(currentDoc))
            setSavedLabel("just now")
          } else {
            showNotice(result.error ?? "Could not save your project.")
          }
        } catch (error) {
          console.error("[v0] studio save failed:", error)
          showNotice("Something went wrong while saving. Try again.")
        } finally {
          updateUi({ saving: false })
        }
      })()
    },
    [getAudio, router, showNotice, updateUi, userId],
  )

  const openFilePicker = useCallback(() => {
    fileInputRef.current?.click()
  }, [])

  const importFiles = useCallback(
    async (files: File[], beat?: number) => {
      const audioFiles = files.filter(
        (file) => file.type.startsWith("audio/") || /\.(mp3|wav|m4a|aac|ogg|flac)$/i.test(file.name),
      )
      if (audioFiles.length === 0) return
      const audio = getAudio()
      const initial = docRef.current
      const virtualTracks: Track[] = initial.tracks.map((track) => ({
        ...track,
        regions: track.regions.map((region) => ({ ...region })),
      }))
      let selectedId = initial.selectedTrackId
      const start = Math.max(0, beat ?? 0)

      for (const file of audioFiles) {
        const bufferId = nextId("buf")
        try {
          const asset = await audio.decodeFile(bufferId, file)
          const bpm = docRef.current.bpm
          const lengthBeats = Math.max(1, asset.duration * (bpm / 60))
          let target = virtualTracks.find((track) => track.id === selectedId)
          const overlaps =
            target?.regions.some(
              (region) => start < region.start + region.length && start + lengthBeats > region.start,
            ) ?? false

          if (!target || overlaps) {
            const id = nextId("track")
            const created: Track = { ...EMPTY_TRACK, id, name: file.name, regions: [] }
            virtualTracks.push(created)
            selectedId = id
            target = created
            dispatch({ type: "ADD_TRACK", id })
            dispatch({ type: "SET_TRACK_NAME", id, name: file.name })
          } else if (!target.name) {
            target.name = file.name
            dispatch({ type: "SET_TRACK_NAME", id: target.id, name: file.name })
          }

          const region = {
            id: nextId("region"),
            name: "",
            start,
            length: lengthBeats,
            bufferId,
          }
          target.regions.push(region)
          dispatch({ type: "ADD_REGION", trackId: target.id, region })
          setUiState((prev) => ({
            ...prev,
            assetsVersion: prev.assetsVersion + 1,
            selectedRegionId: region.id,
            regionNameActive: false,
            panelOpen: true,
          }))
        } catch (error) {
          console.error("[v0] Could not decode audio file:", file.name, error)
        }
      }
    },
    [getAudio],
  )

  const addTrack = useCallback(() => {
    const id = nextId("track")
    const index = docRef.current.tracks.length + 1
    void index
    dispatch({ type: "ADD_TRACK", id })
  }, [])

  const duplicateTrack = useCallback((id: string) => {
    const source = docRef.current.tracks.find((track) => track.id === id)
    if (!source) return
    dispatch({
      type: "DUPLICATE_TRACK",
      id,
      newId: nextId("track"),
      regionIds: source.regions.map(() => nextId("region")),
    })
  }, [])

  const deleteTrack = useCallback((id: string) => {
    dispatch({ type: "DELETE_TRACK", id })
  }, [])

  const selectTrack = useCallback((id: string) => {
    dispatch({ type: "SELECT_TRACK", id })
    setUiState((prev) => ({ ...prev, regionNameActive: false }))
  }, [])

  const toggleMute = useCallback((id: string) => {
    dispatch({ type: "TOGGLE_MUTE", id })
  }, [])

  const toggleSolo = useCallback((id: string) => {
    dispatch({ type: "TOGGLE_SOLO", id })
  }, [])

  const openPanel = useCallback((tab?: "autopitch" | "effects" | "editor") => {
    setUiState((prev) => ({ ...prev, panelOpen: true, bottomTab: tab ?? prev.bottomTab }))
  }, [])

  const closePanel = useCallback(() => {
    setUiState((prev) => ({ ...prev, panelOpen: false }))
  }, [])

  const selectRegion = useCallback((trackId: string, regionId: string | null) => {
    dispatch({ type: "SELECT_TRACK", id: trackId })
    setUiState((prev) => ({
      ...prev,
      selectedRegionId: regionId,
      regionNameActive: regionId !== null ? false : prev.regionNameActive,
    }))
  }, [])

  const setSideTab = useCallback((tab: "lyrics" | "loops" | "beats" | "history" | "mastering") => {
    setUiState((prev) => ({ ...prev, sideTab: prev.sideTab === tab ? null : tab }))
  }, [])

  const closeSideTab = useCallback(() => {
    setUiState((prev) => ({ ...prev, sideTab: null }))
  }, [])

  const toggleShortcuts = useCallback(() => {
    setUiState((prev) => ({ ...prev, shortcutsOpen: !prev.shortcutsOpen }))
  }, [])

  const finishReading = useCallback(() => {
    setUiState((prev) => ({ ...prev, regionNameActive: false }))
  }, [])

  const actions = useMemo<StudioActions>(
    () => ({
      undo,
      redo,
      seek,
      nudgePlayhead,
      togglePlay,
      stop,
      jumpToStart,
      toggleRecord,
      save,
      openFilePicker,
      importFiles,
      addTrack,
      duplicateTrack,
      deleteTrack,
      selectTrack,
      toggleMute,
      toggleSolo,
      openPanel,
      closePanel,
      selectRegion,
      setSideTab,
      closeSideTab,
      toggleShortcuts,
      finishReading,
    }),
    [
      undo,
      redo,
      seek,
      nudgePlayhead,
      togglePlay,
      stop,
      jumpToStart,
      toggleRecord,
      save,
      openFilePicker,
      importFiles,
      addTrack,
      duplicateTrack,
      deleteTrack,
      selectTrack,
      toggleMute,
      toggleSolo,
      openPanel,
      closePanel,
      selectRegion,
      setSideTab,
      closeSideTab,
      toggleShortcuts,
      finishReading,
    ],
  )

  // Keep the visible playhead and clock in sync when paused (seek, undo, zoom, bpm or clock mode).
  useEffect(() => {
    if (playingRef.current) return
    playheadRef.current = doc.playhead
    paint()
  }, [doc.playhead, doc.pxPerBeat, doc.bpm, ui.timeMode, paint])

  // Tempo changes while the transport runs: re-anchor the timer and reschedule audio.
  useEffect(() => {
    if (playingRef.current) anchorAudio(playheadRef.current)
  }, [doc.bpm, anchorAudio])

  // Live mix changes while playing.
  useEffect(() => {
    const audio = audioRef.current
    if (!audio || !playingRef.current) return
    audio.setMasterDb(doc.masterVolumeDb)
    const anySolo = doc.tracks.some((track) => track.solo)
    for (const track of doc.tracks) {
      audio.setTrackMix(track.id, track.volumeDb, track.pan, !track.muted && (!anySolo || track.solo))
    }
  }, [doc.masterVolumeDb, doc.tracks])

  useEffect(() => {
    document.title = `${doc.name} - Studio`
  }, [doc.name])

  useEffect(() => {
    const input = fileInputRef.current
    void input
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
      if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current)
      audioRef.current?.dispose()
      audioRef.current = null
    }
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      const typing =
        !!target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      const onControl =
        !!target &&
        (target.tagName === "BUTTON" ||
          target.tagName === "A" ||
          target.getAttribute("role") === "slider")
      const mod = event.metaKey || event.ctrlKey
      const key = event.key
      const lower = key.toLowerCase()

      if (typing) {
        if (mod && lower === "s") {
          event.preventDefault()
          save()
        }
        return
      }

      if (mod && lower === "s") {
        event.preventDefault()
        save()
        return
      }
      if (mod && key === "/") {
        event.preventDefault()
        updateUi({ shortcutsOpen: !uiRef.current.shortcutsOpen })
        return
      }
      if (mod && lower === "z") {
        event.preventDefault()
        if (event.shiftKey) redo()
        else undo()
        return
      }
      if (mod && (key === "+" || key === "=")) {
        event.preventDefault()
        dispatch({ type: "ZOOM", dir: 1 })
        return
      }
      if (mod && (key === "-" || key === "_")) {
        event.preventDefault()
        dispatch({ type: "ZOOM", dir: -1 })
        return
      }
      if (mod && lower === "k") {
        event.preventDefault()
        updateUi({ musicalTyping: !uiRef.current.musicalTyping })
        return
      }

      if (key === " " && !onControl) {
        event.preventDefault()
        if (event.shiftKey) {
          if (playingRef.current) {
            pauseTransport()
          } else if (docRef.current.cycle) {
            startTransport(docRef.current.cycleStart)
          } else {
            startTransport(0)
          }
        } else {
          togglePlay()
        }
        return
      }
      if (key === "Enter" && !onControl) {
        event.preventDefault()
        jumpToStart()
        return
      }
      if (key === "Escape") {
        updateUi({ shortcutsOpen: false, sideTab: null })
        return
      }
      if (onControl) return

      if (event.shiftKey && !mod) {
        const selected = docRef.current.selectedTrackId
        switch (lower) {
          case "m":
            event.preventDefault()
            toggleMute(selected)
            return
          case "s":
            event.preventDefault()
            toggleSolo(selected)
            return
          case "t":
            event.preventDefault()
            addTrack()
            return
          case "d":
            event.preventDefault()
            duplicateTrack(selected)
            return
          case "delete":
          case "backspace":
            event.preventDefault()
            deleteTrack(selected)
            return
          case "a":
            event.preventDefault()
            updateUi({ automationVisible: !uiRef.current.automationVisible })
            return
        }
        return
      }
      if (mod || event.altKey) return

      switch (lower) {
        case "r":
          event.preventDefault()
          toggleRecord()
          break
        case "c":
          event.preventDefault()
          dispatch({ type: "TOGGLE_CYCLE" })
          break
        case "m":
          event.preventDefault()
          dispatch({ type: "TOGGLE_METRONOME" })
          break
        case "g":
          event.preventDefault()
          dispatch({ type: "TOGGLE_SNAP" })
          break
        case "l":
          event.preventDefault()
          setSideTab("loops")
          break
        case "a":
          event.preventDefault()
          updateUi({ automationVisible: !uiRef.current.automationVisible })
          break
        case "arrowleft":
          event.preventDefault()
          nudgePlayhead(-1)
          break
        case "arrowright":
          event.preventDefault()
          nudgePlayhead(1)
          break
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [
    addTrack,
    deleteTrack,
    duplicateTrack,
    jumpToStart,
    nudgePlayhead,
    pauseTransport,
    redo,
    save,
    setSideTab,
    startTransport,
    toggleMute,
    togglePlay,
    toggleRecord,
    toggleSolo,
    undo,
    updateUi,
  ])

  const serialized = useMemo(() => JSON.stringify(doc), [doc])
  const dirty = serialized !== savedJson

  const handleFileChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(event.target.files ?? [])
      event.target.value = ""
      if (files.length) void importFiles(files, 0)
    },
    [importFiles],
  )

  const value = useMemo<StudioContextValue>(
    () => ({
      state,
      doc,
      dispatch,
      ui,
      updateUi,
      actions,
      dirty,
      savedLabel,
      notice,
      showNotice,
      playheadElRef,
      timeDisplayElRef,
      getAudio,
    }),
    [state, doc, dispatch, ui, updateUi, actions, dirty, savedLabel, notice, showNotice, getAudio],
  )

  return (
    <StudioContext.Provider value={value}>
      <div className="relative isolate h-dvh w-full overflow-x-auto overflow-y-hidden bg-ink [color-scheme:dark]">
        <div className="christmas-scene studio-scene" aria-hidden="true">
          <Snowfall />
        </div>
        <div className="relative z-10 flex h-full min-w-[1180px] flex-col overflow-hidden">
          <StudioHeader />
          <div className="relative flex min-h-0 flex-1">
            <div className="flex min-h-0 min-w-0 flex-1 flex-col">
              <div className="flex min-h-0 flex-1">
                <TrackHeaderColumn />
                <Timeline />
              </div>
              {ui.panelOpen ? <BottomPanel /> : null}
            </div>
            {ui.sideTab ? <SidePanel /> : null}
          </div>
          <StudioFooter />
          {ui.shortcutsOpen ? <ShortcutsFlyout /> : null}
          {notice ? (
            <div
              role="status"
              aria-live="polite"
              className="app-rise pointer-events-none absolute bottom-24 left-1/2 z-50 max-w-[min(520px,calc(100vw-32px))] -translate-x-1/2 rounded-full bg-fg px-4 py-2 text-center text-[13px] font-medium text-ink shadow-xl"
            >
              {notice}
            </div>
          ) : null}
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            multiple
            className="hidden"
            onChange={handleFileChange}
          />
        </div>
      </div>
    </StudioContext.Provider>
  )
}

export type { StudioDoc }
