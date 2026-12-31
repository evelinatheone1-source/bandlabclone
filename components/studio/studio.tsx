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
import { loadStudioRevision, publishStudioTrack, saveStudioProject } from "@/lib/actions"
import { CONFETTI_ANIMATION } from "@/lib/bandlab-official"
import { uploadStudioBlob } from "@/lib/studio-blob"
import type {
  PublicationDraft,
  PublicationMetadata,
  StudioResult,
  StudioRevisionSummary,
} from "@/lib/studio-publication"
import { StudioContext, type StudioActions, type StudioContextValue, type UiState } from "./studio-context"
import {
  BEATS_PER_BAR,
  createInitialDoc,
  createInitialState,
  formatBarsBeats,
  formatTime,
  mobilePxPerBeat,
  normalizeStudioDoc,
  studioReducer,
  type StudioDoc,
  type Track,
} from "./studio-state"
import { StudioAudio, computePeaks, decodeAudioBuffer, renderMixdown } from "./studio-audio"
import { VoiceRecorder } from "./voice-recorder"
import { createTrackFxHandle } from "./track-fx"
import {
  AutoPitchEngine,
  buildProcessorSettings,
  type AutoPitchInsert,
} from "@/src/audio/autopitch/AutoPitchEngine"
import { DEFAULT_AUTOPITCH_SETTINGS } from "@/src/audio/autopitch/types"
import { StudioHeader } from "./header"
import { TrackHeaderColumn } from "./track-headers"
import { Timeline } from "./timeline"
import { BottomPanel } from "./bottom-panel"
import { StudioFooter } from "./footer"
import { SidePanel } from "./side-panel"
import { ShortcutsFlyout } from "./shortcuts-flyout"
import { LottiePlayer } from "./lottie-player"
import { StudioBootScreen } from "./studio-boot-screen"
import { MobileStudio } from "./mobile-studio"
import { PublishFlow } from "./publish-flow"
import { cn } from "@/lib/utils"
import "./bandlab-official.css"
import "./publish-flow.css"
import "./share-menu.css"
import "./mobile/mobile-clip-actions.css"

const INITIAL_UI: UiState = {
  playing: false,
  recording: false,
  recordingTrackId: null,
  recordingStartBeat: null,
  recordingViewTrackId: null,
  panelOpen: true,
  bottomTab: "autopitch",
  sideTab: null,
  shortcutsOpen: false,
  autoPitchAdvanced: false,
  monitoring: false,
  regionNameActive: true,
  saving: false,
  publishOpen: false,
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
  autopitch: { ...DEFAULT_AUTOPITCH_SETTINGS },
}

export function Studio({
  userId,
  initialDoc = null,
  initialRevisions = [],
  savedLabel: initialSavedLabel = "Not saved yet",
  layout = "auto",
}: {
  userId: string
  initialDoc?: StudioDoc | null
  initialRevisions?: StudioRevisionSummary[]
  savedLabel?: string
  /** "phone" / "desktop" pin the layout from the preview switch; "auto" follows the CSS breakpoint. */
  layout?: "auto" | "phone" | "desktop"
}) {
  const router = useRouter()
  const [state, dispatch] = useReducer(studioReducer, initialDoc ?? createInitialDoc(), createInitialState)
  const doc = state.doc
  const [ui, setUiState] = useState<UiState>(INITIAL_UI)
  const [savedJson, setSavedJson] = useState(() => JSON.stringify(state.doc))
  const [savedLabel, setSavedLabel] = useState(initialSavedLabel)
  const [revisions, setRevisions] = useState<StudioRevisionSummary[]>(initialRevisions)
  const [notice, setNotice] = useState<string | null>(null)
  const noticeTimerRef = useRef<number | null>(null)
  const savingRef = useRef(false)
  const [celebration, setCelebration] = useState(0)
  const [boot, setBoot] = useState({ ready: false, progress: 6, label: "Warming up the audio engine" })
  const [bootVisible, setBootVisible] = useState(true)
  const hideBoot = useCallback(() => setBootVisible(false), [])

  const rememberRevision = useCallback((revision: StudioRevisionSummary) => {
    setRevisions((previous) =>
      previous.some((item) => item.id === revision.id) ? previous : [revision, ...previous].slice(0, 40),
    )
  }, [])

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
  const getAudioRef = useRef<(() => StudioAudio) | null>(null)
  const engineRef = useRef<AutoPitchEngine | null>(null)
  const engineDisposeTimerRef = useRef<number | null>(null)
  const recorderRef = useRef<VoiceRecorder | null>(null)
  const getRecorder = useCallback((): VoiceRecorder => {
    if (!recorderRef.current) recorderRef.current = new VoiceRecorder()
    return recorderRef.current
  }, [])

  const createEngine = useCallback(
    (): AutoPitchEngine =>
      new AutoPitchEngine({
        getContext: () => {
          const audio = getAudioRef.current?.()
          if (!audio) throw new Error("Audio engine is not ready.")
          return audio.ensureContext()
        },
        onError: (message) => showNotice(message),
      }),
    [showNotice],
  )

  const getAudio = useCallback((): StudioAudio => {
    if (!audioRef.current) {
      const audio = new StudioAudio()
      // Factories are attached to the instance itself so a remount can never lose them.
      audio.setInsertFactory((context, track) => {
        const engine = engineRef.current ?? (engineRef.current = createEngine())
        const current = docRef.current
        const settings = buildProcessorSettings(track.autopitch, current.keyRoot, current.scale)
        return engine.createInsert(track.id, settings) as Promise<AutoPitchInsert | null>
      })
      audio.setFxFactory((context, preset) => createTrackFxHandle(context, preset))
      audioRef.current = audio
    }
    return audioRef.current
  }, [createEngine])
  getAudioRef.current = getAudio

  const getEngine = useCallback((): AutoPitchEngine => {
    if (!engineRef.current) engineRef.current = createEngine()
    return engineRef.current
  }, [createEngine])

  const assetLoadsRef = useRef<Map<string, Promise<void>>>(new Map())

  /** Fetches and decodes saved clips that aren't in memory yet; shared by the reopen effect and publishing. */
  const loadSavedAssets = useCallback(
    async (targetDoc: StudioDoc): Promise<number> => {
      const audio = getAudio()
      const jobs: Promise<void>[] = []
      let loaded = 0
      for (const track of targetDoc.tracks) {
        for (const region of track.regions) {
          const bufferId = region.bufferId
          const pathname = region.bufferPathname
          if (!bufferId || !pathname || audio.assets.has(bufferId)) continue
          let job = assetLoadsRef.current.get(bufferId)
          if (!job) {
            job = audio
              .decodeUrl(bufferId, `/api/studio/assets?pathname=${encodeURIComponent(pathname)}`)
              .then(() => {
                loaded += 1
              })
              .catch((error) => {
                console.log("[v0] could not reload saved audio asset:", pathname, error)
              })
              .finally(() => {
                assetLoadsRef.current.delete(bufferId)
              })
            assetLoadsRef.current.set(bufferId, job)
          }
          jobs.push(job)
        }
      }
      if (jobs.length > 0) await Promise.all(jobs)
      return loaded
    },
    [getAudio],
  )

  // Loading screen: stays up until the audio engine, AutoPitch worklet + WASM, FX chains and saved takes are ready.
  useEffect(() => {
    let cancelled = false
    const step = (progress: number, label: string) => {
      if (!cancelled) setBoot({ ready: false, progress, label })
    }
    const run = async () => {
      try {
        step(12, "Starting the audio engine")
        const audio = getAudio()
        audio.ensureContext()
        step(22, "Loading AutoPitch and FX")
        await audio.warmUp(docRef.current)
        step(64, "Loading your saved takes")
        await loadSavedAssets(docRef.current)
        step(96, "Almost ready")
      } catch (error) {
        console.log("[v0] studio preload hit an error:", error instanceof Error ? error.message : error)
      }
      if (cancelled) return
      await new Promise<void>((resolve) => window.setTimeout(resolve, 200))
      if (!cancelled) setBoot({ ready: true, progress: 100, label: "Ready" })
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [getAudio, loadSavedAssets])

  const playheadElRef = useRef<HTMLDivElement | null>(null)
  const mobilePlayheadElRef = useRef<HTMLDivElement | null>(null)
  const mobilePlayheadSyncRef = useRef<((beats: number, pxPerBeat: number) => void) | null>(null)
  const timeDisplayElRef = useRef<HTMLSpanElement | null>(null)
  const mobileTimeDisplayElRef = useRef<HTMLSpanElement | null>(null)
  const mobileTimeTenthsElRef = useRef<HTMLSpanElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const playheadRef = useRef(doc.playhead)
  const playingRef = useRef(false)
  const recordingRef = useRef(false)
  const pendingRecordRef = useRef(false)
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
    if (playheadElRef.current) playheadElRef.current.style.transform = `translate3d(${beats * current.pxPerBeat}px, 0, 0)`
    if (mobilePlayheadSyncRef.current) {
      // The phone playhead stays put; its timeline slides underneath it.
      mobilePlayheadSyncRef.current(beats, mobilePxPerBeat(current.pxPerBeat))
    } else if (mobilePlayheadElRef.current) {
      mobilePlayheadElRef.current.style.transform = `translate3d(${beats * mobilePxPerBeat(current.pxPerBeat)}px, 0, 0)`
    }
    const seconds = (beats * 60) / current.bpm
    const timeMode = uiRef.current.timeMode === "time"
    const text = timeMode ? formatTime(seconds) : formatBarsBeats(beats)
    if (timeDisplayElRef.current) timeDisplayElRef.current.textContent = text
    // The phone timecode dims its tenths ("00:00" + ".0"), so they are painted in their own span.
    if (mobileTimeDisplayElRef.current) mobileTimeDisplayElRef.current.textContent = timeMode ? text.slice(0, -2) : text
    if (mobileTimeTenthsElRef.current) mobileTimeTenthsElRef.current.textContent = timeMode ? text.slice(-2) : ""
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
    // Stopping the transport (space bar, stop button, project end) while a vocal take is
    // recording finalizes the take instead of dropping it.
    if (recordingRef.current || pendingRecordRef.current) {
      stopRecordingRef.current?.()
      return
    }
    if (!playingRef.current) return
    playingRef.current = false
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    getAudio().stop()
    dispatch({ type: "SET_PLAYHEAD", beats: playheadRef.current })
    setUiState((prev) => ({ ...prev, playing: false }))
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
        getAudio().click(
          Math.round(nextClickRef.current) % BEATS_PER_BAR === 0,
          current.metronomeSound,
        )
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

  const recordingStartBeatRef = useRef(0)
  const recordingTrackIdRef = useRef<string | null>(null)
  const stopRecordingRef = useRef<(() => void) | null>(null)

  const stopRecording = useCallback(() => {
    const recorder = getRecorder()
    const capturing = recordingRef.current
    pendingRecordRef.current = false
    recordingRef.current = false

    // Freeze the timeline and stop the clock in the same tap as the microphone.
    playingRef.current = false
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    getAudio().stop()
    dispatch({ type: "SET_PLAYHEAD", beats: playheadRef.current })
    setUiState((prev) => ({ ...prev, playing: false, recording: false }))
    paint()

    if (!capturing || !recorder.isCapturing()) {
      recorder.cancel()
      setUiState((prev) => ({
        ...prev,
        recordingTrackId: null,
        recordingStartBeat: null,
        recordingViewTrackId: null,
      }))
      return
    }

    const trackId = recordingTrackIdRef.current ?? docRef.current.selectedTrackId
    const startBeat = recordingStartBeatRef.current
    // `recorder.stop()` stops the MediaRecorder and every mic track before its first await.
    const take = recorder.stop()
    // Dropping recordingViewTrackId now lets the recording sheet slide down over the timeline.
    setUiState((prev) => ({ ...prev, recordingTrackId: null, recordingStartBeat: null, recordingViewTrackId: null }))
    void (async () => {
      try {
        const blob = await take
        const ctx = getAudio().ensureContext()
        const buffer = await decodeAudioBuffer(ctx, await blob.arrayBuffer())
        const asset = { buffer, peaks: computePeaks(buffer), duration: buffer.duration }
        const bufferId = nextId("buf")
        getAudio().assets.set(bufferId, asset)
        const current = docRef.current
        const track = current.tracks.find((candidate) => candidate.id === trackId)
        if (!track) throw new Error("The recorded track is no longer available.")
        const start = Math.max(0, Math.min(current.projectBars * BEATS_PER_BAR, startBeat))
        const length = Math.max(BEATS_PER_BAR / 16, asset.duration * (current.bpm / 60))
        const region = { id: nextId("region"), name: "", start, length, bufferId }
        // Show the clip on its track immediately; the Blob upload finishes in the background.
        dispatch({ type: "ADD_REGION", trackId: track.id, region })
        if (!track.name) dispatch({ type: "SET_TRACK_NAME", id: track.id, name: "Vocal take" })
        setUiState((previous) => ({
          ...previous,
          assetsVersion: previous.assetsVersion + 1,
          selectedRegionId: region.id,
          regionNameActive: false,
        }))
        void uploadStudioBlob({
          ownerId: userId,
          folder: "assets",
          data: blob,
          filename: "take",
          contentType: blob.type,
        })
          .then((uploaded) => {
            dispatch({
              type: "UPDATE_REGION",
              trackId: track.id,
              regionId: region.id,
              patch: { bufferPathname: uploaded.pathname },
            })
          })
          .catch((uploadError) => {
            console.log("[v0] recorded take upload failed:", uploadError instanceof Error ? uploadError.message : uploadError)
          })
      } catch (error) {
        showNotice(error instanceof Error ? error.message : "Could not store the recorded take.")
        setUiState((prev) => (prev.recordingViewTrackId ? { ...prev, recordingViewTrackId: null } : prev))
      }
    })()
  }, [dispatch, getAudio, getRecorder, paint, showNotice, userId])

  stopRecordingRef.current = stopRecording

  const toggleRecord = useCallback(() => {
    if (recordingRef.current || pendingRecordRef.current) {
      stopRecording()
      return
    }
    const trackId = docRef.current.selectedTrackId
    if (!docRef.current.tracks.some((track) => track.id === trackId)) return
    const startBeat = playheadRef.current
    pendingRecordRef.current = true
    recordingTrackIdRef.current = trackId
    recordingStartBeatRef.current = startBeat
    setUiState((prev) => ({
      ...prev,
      recording: true,
      recordingTrackId: trackId,
      recordingStartBeat: startBeat,
      recordingViewTrackId: trackId,
      selectedRegionId: null,
    }))
    const recorder = getRecorder()
    void (async () => {
      try {
        await recorder.start(getAudio().ensureContext())
      } catch (error) {
        if (!pendingRecordRef.current) return
        pendingRecordRef.current = false
        recordingRef.current = false
        setUiState((prev) => ({
          ...prev,
          recording: false,
          recordingTrackId: null,
          recordingStartBeat: null,
          recordingViewTrackId: null,
        }))
        showNotice(error instanceof Error ? error.message : "Microphone access was denied.")
        return
      }
      if (!pendingRecordRef.current) {
        recorder.cancel()
        return
      }
      pendingRecordRef.current = false
      recordingRef.current = true
      recordingStartBeatRef.current = playheadRef.current
      setUiState((prev) => ({ ...prev, recordingStartBeat: recordingStartBeatRef.current }))
      startTransport(playheadRef.current)
    })()
  }, [getAudio, getRecorder, showNotice, startTransport, stopRecording])

  const undo = useCallback(() => {
    dispatch({ type: "UNDO" })
  }, [])
  const redo = useCallback(() => {
    dispatch({ type: "REDO" })
  }, [])

  const save = useCallback(() => {
    if (savingRef.current) return
    savingRef.current = true
    updateUi({ saving: true })
    void (async () => {
      try {
        const currentDoc = docRef.current
        const result = await saveStudioProject({ name: currentDoc.name, doc: currentDoc })
        if (!result.ok) {
          showNotice(result.error ?? "Could not save your project.")
          return
        }
        setSavedJson(JSON.stringify(currentDoc))
        setSavedLabel("just now")
        if (result.revision) rememberRevision(result.revision)
        showNotice(
          result.created === false
            ? "No changes since the last saved version."
            : "Saved a new version. Earlier versions are kept.",
        )
      } catch (error) {
        console.error("[v0] studio save failed:", error)
        showNotice("Something went wrong while saving. Try again.")
      } finally {
        savingRef.current = false
        updateUi({ saving: false })
      }
    })()
  }, [rememberRevision, showNotice, updateUi])

  const publish = useCallback(
    async (draft: PublicationDraft): Promise<StudioResult> => {
      if (savingRef.current) {
        return { ok: false, error: "A save is already in progress. Try again in a moment." }
      }
      const title = draft.title.trim().slice(0, 100)
      if (!title) {
        const error = "Add a name before publishing."
        showNotice(error)
        return { ok: false, error }
      }

      savingRef.current = true
      updateUi({ saving: true })
      try {
        const currentDoc = docRef.current
        await loadSavedAssets(currentDoc)
        const rendered = await renderMixdown(currentDoc, getAudio().assets, {
          onEffectError: (message) => showNotice(message),
        })
        if (!rendered) {
          const error = "Import or record audio before publishing."
          showNotice(error)
          return { ok: false, error }
        }

        let audioPathname: string
        try {
          const uploaded = await uploadStudioBlob({
            ownerId: userId,
            folder: "tracks",
            data: rendered.blob,
            filename: `${title}.wav`,
            contentType: "audio/wav",
          })
          audioPathname = uploaded.pathname
        } catch (uploadError) {
          console.log("[v0] studio mixdown upload failed:", uploadError instanceof Error ? uploadError.message : uploadError)
          const error = "Could not upload the mixdown. Try again."
          showNotice(error)
          return { ok: false, error }
        }

        const result = await publishStudioTrack({
          title,
          description: draft.description,
          genre: draft.genre,
          mastering: draft.mastering,
          coverKey: draft.coverKey,
          coverDataUrl: draft.coverKey ? null : (draft.coverDataUrl ?? null),
          allowForks: draft.allowForks,
          bandName: draft.bandName,
          audioPathname,
          durationSeconds: rendered.duration,
        })
        if (!result.ok) {
          const error = result.error ?? "Could not publish your track."
          showNotice(error)
          return { ok: false, error }
        }

        const publishedDoc: StudioDoc = { ...currentDoc, name: title }
        dispatch({ type: "SET_PROJECT_NAME", name: title })
        const publication: PublicationMetadata = {
          title,
          description: draft.description.trim().slice(0, 250),
          genre: draft.genre,
          mastering: draft.mastering,
          coverKey: draft.coverKey,
          allowForks: draft.allowForks,
          bandName: draft.bandName?.trim() || null,
        }
        const saved = await saveStudioProject({
          name: title,
          doc: publishedDoc,
          kind: "publish",
          publication,
        })
        if (saved.ok) {
          setSavedJson(JSON.stringify(publishedDoc))
          setSavedLabel("just now")
          if (saved.revision) rememberRevision(saved.revision)
          showNotice(`Published "${title}" to your Library.`)
        } else {
          showNotice("Published, but the project save failed. Use Save to keep this version.")
        }
        setCelebration((count) => count + 1)
        router.refresh()
        return { ok: true }
      } catch (error) {
        console.error("[v0] studio publish failed:", error)
        const message = "Something went wrong while publishing. Try again."
        showNotice(message)
        return { ok: false, error: message }
      } finally {
        savingRef.current = false
        updateUi({ saving: false })
      }
    },
    [getAudio, loadSavedAssets, rememberRevision, router, showNotice, updateUi, userId],
  )

  const restoreRevision = useCallback(
    async (id: string): Promise<StudioResult> => {
      if (recordingRef.current || pendingRecordRef.current) {
        return { ok: false, error: "Finish recording before restoring a version." }
      }
      const result = await loadStudioRevision({ id })
      if (!result.ok || !result.revision) {
        const error = result.error ?? "Could not open that version."
        showNotice(error)
        return { ok: false, error }
      }
      if (playingRef.current) pauseTransport()
      const nextDoc = normalizeStudioDoc(result.revision.doc)
      playheadRef.current = nextDoc.playhead
      dispatch({ type: "REPLACE_DOC", doc: nextDoc })
      setUiState((prev) => ({ ...prev, selectedRegionId: null, recordingViewTrackId: null }))
      showNotice(`Restored "${result.revision.name}" as your working copy. Save to keep it as a new version.`)
      return { ok: true }
    },
    [pauseTransport, showNotice],
  )

  const openFilePicker = useCallback(() => {
    fileInputRef.current?.click()
  }, [])

  const importFiles = useCallback(
    async (files: File[], beat?: number) => {
      if (files.length === 0) return
      const audioFiles = files.filter(
        (file) =>
          file.type.startsWith("audio/") ||
          /\.(mp3|m4a|mp4|wav|wave|aac|ogg|oga|opus|flac|aif|aiff|caf|webm)$/i.test(file.name),
      )
      if (audioFiles.length === 0) {
        showNotice("That file isn't an audio clip. Choose an MP3, M4A, WAV or AAC file.")
        return
      }
      const audio = getAudio()
      const initial = docRef.current
      const virtualTracks: Track[] = initial.tracks.map((track) => ({
        ...track,
        regions: track.regions.map((region) => ({ ...region })),
      }))
      let selectedId = initial.selectedTrackId
      const start = Math.max(0, beat ?? playheadRef.current)

      for (const file of audioFiles) {
        const bufferId = nextId("buf")
        try {
          // decodeAudioData rejects unsupported or corrupt files; surface that to the user.
          const asset = await audio.decodeFile(bufferId, file)
          let bufferPathname: string | undefined
          try {
            const uploaded = await uploadStudioBlob({
              ownerId: userId,
              folder: "assets",
              data: file,
              filename: file.name,
              contentType: file.type,
            })
            bufferPathname = uploaded.pathname
          } catch (uploadError) {
            console.log("[v0] audio asset upload failed:", file.name, uploadError instanceof Error ? uploadError.message : uploadError)
            showNotice(`Couldn't upload "${file.name}" to storage. Re-import it before reopening this project.`)
          }
          const bpm = docRef.current.bpm
          const lengthBeats = Math.max(BEATS_PER_BAR / 16, asset.duration * (bpm / 60))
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
            bufferPathname,
          }
          target.regions.push(region)
          dispatch({ type: "SELECT_TRACK", id: target.id })
          dispatch({ type: "ADD_REGION", trackId: target.id, region })
          setUiState((prev) => ({
            ...prev,
            assetsVersion: prev.assetsVersion + 1,
            selectedRegionId: region.id,
            regionNameActive: false,
            panelOpen: true,
            recordingViewTrackId: null,
          }))
        } catch (error) {
          console.log("[v0] Could not decode audio file:", file.name, error)
          showNotice(`Couldn't decode "${file.name}". Try a different audio file.`)
        }
      }
    },
    [getAudio, showNotice, userId],
  )

  const addTrack = useCallback((options?: { name?: string; kind?: Track["kind"] }) => {
    const id = nextId("track")
    dispatch({ type: "ADD_TRACK", id, ...options })
    return id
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
      publish,
      restoreRevision,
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
      publish,
      restoreRevision,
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

  // Decode the official BandLab metronome clicks as soon as the metronome is enabled.
  useEffect(() => {
    if (!doc.metronome) return
    void getAudio().prepareMetronome(doc.metronomeSound)
  }, [doc.metronome, doc.metronomeSound, getAudio])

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

  const selectedTrack = useMemo(
    () => doc.tracks.find((track) => track.id === doc.selectedTrackId) ?? doc.tracks[0],
    [doc.tracks, doc.selectedTrackId],
  )

  // Turning AutoPitch on/off or changing key/scale while playing rebuilds the insert chain so the
  // change is audible immediately. Parameter tweaks reuse the live insert and do not restart audio.
  const autopitchChainRef = useRef("")
  useEffect(() => {
    const signature =
      `${doc.keyRoot}:${doc.scale}|` +
      doc.tracks
        .map((track) => `${track.id}:${track.autopitch.enabled && !track.autopitch.bypass && track.autopitch.amount > 0 ? 1 : 0}`)
        .join(",")
    const previous = autopitchChainRef.current
    autopitchChainRef.current = signature
    if (previous && previous !== signature && playingRef.current) {
      anchorAudio(playheadRef.current)
    }
  }, [doc.tracks, doc.keyRoot, doc.scale, anchorAudio])

  // Keep AutoPitch settings, project key and the selected track in sync with the engine.
  useEffect(() => {
    const engine = engineRef.current
    if (!engine) return
    engine.setSelectedTrack(selectedTrack?.id ?? null)
    for (const track of doc.tracks) {
      engine.updateTrackSettings(
        track.id,
        buildProcessorSettings(track.autopitch, doc.keyRoot, doc.scale),
      )
    }
    if (selectedTrack) {
      engine.setLiveSettings(buildProcessorSettings(selectedTrack.autopitch, doc.keyRoot, doc.scale))
      engine.setLiveEnabled(selectedTrack.autopitch.enabled, false)
    } else {
      engine.setLiveEnabled(false, false)
    }
  }, [doc.tracks, doc.keyRoot, doc.scale, selectedTrack])

  useEffect(() => {
    engineRef.current?.setMonitoring(ui.monitoring)
  }, [ui.monitoring])

  useEffect(() => {
    document.title = `${doc.name} - Studio`
  }, [doc.name])

  // Saved regions carry private Blob pathnames; fetch and decode them after reopening or restoring a project.
  useEffect(() => {
    let active = true
    void loadSavedAssets(doc).then((loaded) => {
      if (active && loaded > 0) {
        setUiState((prev) => ({ ...prev, assetsVersion: prev.assetsVersion + 1 }))
      }
    })
    return () => {
      active = false
    }
  }, [doc, loadSavedAssets])

  useEffect(() => {
    const input = fileInputRef.current
    void input
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
      // The notice timer is left running: StrictMode's simulated unmount would otherwise cancel the
      // auto-dismiss of a notice raised while mounting (e.g. an imported FX preset) and pin it on screen.
      audioRef.current?.dispose()
      audioRef.current = null
      recorderRef.current?.dispose()
      recorderRef.current = null
    }
  }, [])

  // Dispose the AutoPitch engine when the studio unmounts. Teardown is deferred
  // a tick so React StrictMode's simulated unmount/remount keeps the same engine
  // instance (the settings sync effect depends on it).
  useEffect(() => {
    if (engineDisposeTimerRef.current !== null) {
      window.clearTimeout(engineDisposeTimerRef.current)
      engineDisposeTimerRef.current = null
    }
    return () => {
      engineDisposeTimerRef.current = window.setTimeout(() => {
        engineDisposeTimerRef.current = null
        engineRef.current?.dispose()
        engineRef.current = null
      }, 0)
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
  const engine = useMemo(() => getEngine(), [getEngine])
  const recorder = getRecorder()

  const handleFileChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(event.target.files ?? [])
      event.target.value = ""
      if (files.length) void importFiles(files)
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
      revisions,
      notice,
      showNotice,
      playheadElRef,
      mobilePlayheadElRef,
      playheadBeatsRef: playheadRef,
      mobilePlayheadSyncRef,
      timeDisplayElRef,
      mobileTimeDisplayElRef,
      mobileTimeTenthsElRef,
      getAudio,
      recorder,
      engine,
    }),
    [
      state,
      doc,
      dispatch,
      ui,
      updateUi,
      actions,
      dirty,
      savedLabel,
      revisions,
      notice,
      showNotice,
      playheadElRef,
      mobilePlayheadElRef,
      playheadRef,
      mobilePlayheadSyncRef,
      timeDisplayElRef,
      mobileTimeDisplayElRef,
      mobileTimeTenthsElRef,
      getAudio,
      recorder,
      engine,
    ],
  )

  const phoneLayout = layout === "phone"
  const desktopLayout = layout === "desktop"

  return (
    <StudioContext.Provider value={value}>
      <div
        className={cn(
          "bl-official relative isolate h-dvh w-full overflow-hidden bg-ink [color-scheme:dark]",
          !phoneLayout &&
            (desktopLayout ? "overflow-x-auto overflow-y-hidden" : "md:overflow-x-auto md:overflow-y-hidden"),
        )}
        data-theme="dark"
      >
        <div
          className={cn(
            "christmas-scene studio-scene",
            phoneLayout ? "hidden" : desktopLayout ? "block" : "hidden md:block",
          )}
          aria-hidden="true"
        >
          <Snowfall />
        </div>
        <div
          className={cn(
            "mix-editor-content relative z-10 h-full min-w-[1180px] flex-col overflow-hidden",
            phoneLayout ? "hidden" : desktopLayout ? "flex" : "hidden md:flex",
          )}
        >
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
        </div>
        <div className={cn("relative z-10 h-full w-full", phoneLayout ? "block" : desktopLayout ? "hidden" : "md:hidden")}>
          <MobileStudio entryReady={!bootVisible} />
        </div>
        {/* Kept out of the `hidden` desktop tree and off `display:none` so iOS Safari opens the picker. */}
        <input
          ref={fileInputRef}
          id="studio-file-input"
          type="file"
          accept="audio/*,.mp3,.m4a,.mp4,.wav,.aac,.ogg,.oga,.opus,.flac,.aif,.aiff,.caf,.webm"
          multiple
          tabIndex={-1}
          aria-hidden="true"
          onChange={handleFileChange}
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: 1,
            height: 1,
            opacity: 0,
            pointerEvents: "none",
          }}
        />
        {ui.publishOpen ? <PublishFlow /> : null}
        {bootVisible ? (
          <StudioBootScreen ready={boot.ready} progress={boot.progress} label={boot.label} onHidden={hideBoot} />
        ) : null}
        {celebration > 0 ? (
          <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[80]">
            <LottiePlayer
              key={celebration}
              src={CONFETTI_ANIMATION}
              loop={false}
              fit="slice"
              className="size-full"
              onComplete={() => setCelebration(0)}
            />
          </div>
        ) : null}
      </div>
    </StudioContext.Provider>
  )
}

export type { StudioDoc }
