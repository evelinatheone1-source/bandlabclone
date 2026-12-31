"use client"

import { createContext, useContext, type Dispatch, type RefObject } from "react"
import type { StudioAction, StudioDoc, StudioState, Track } from "./studio-state"
import type { StudioAudio } from "./studio-audio"
import type { VoiceRecorder } from "./voice-recorder"
import type { AutoPitchEngine } from "@/src/audio/autopitch/AutoPitchEngine"
import type { PublicationDraft, StudioResult, StudioRevisionSummary } from "@/lib/studio-publication"

export type BottomTab = "autopitch" | "effects" | "editor"
export type SideTab = "lyrics" | "loops" | "beats" | "history" | "mastering"

export interface UiState {
  playing: boolean
  recording: boolean
  recordingTrackId: string | null
  recordingStartBeat: number | null
  /** Track shown in the phone recording screen; set while recording and kept after stopping. */
  recordingViewTrackId: string | null
  panelOpen: boolean
  bottomTab: BottomTab
  sideTab: SideTab | null
  shortcutsOpen: boolean
  autoPitchAdvanced: boolean
  monitoring: boolean
  regionNameActive: boolean
  saving: boolean
  publishOpen: boolean
  timeMode: "time" | "beats"
  assetsVersion: number
  automationVisible: boolean
  stretchMode: boolean
  musicalTyping: boolean
  selectedRegionId: string | null
  screenRecording: boolean
  dropActive: boolean
}

export interface StudioActions {
  undo: () => void
  redo: () => void
  seek: (beats: number, options?: { snap?: boolean }) => void
  nudgePlayhead: (deltaBeats: number) => void
  togglePlay: () => void
  stop: () => void
  jumpToStart: () => void
  toggleRecord: () => void
  save: () => void
  publish: (draft: PublicationDraft) => Promise<StudioResult>
  restoreRevision: (id: string) => Promise<StudioResult>
  openFilePicker: () => void
  importFiles: (files: File[], beat?: number) => Promise<void>
  addTrack: (options?: { name?: string; kind?: Track["kind"] }) => string
  duplicateTrack: (id: string) => void
  deleteTrack: (id: string) => void
  selectTrack: (id: string) => void
  toggleMute: (id: string) => void
  toggleSolo: (id: string) => void
  openPanel: (tab?: BottomTab) => void
  closePanel: () => void
  selectRegion: (trackId: string, regionId: string | null) => void
  setSideTab: (tab: SideTab) => void
  closeSideTab: () => void
  toggleShortcuts: () => void
  finishReading: () => void
}

export interface StudioContextValue {
  state: StudioState
  doc: StudioDoc
  dispatch: Dispatch<StudioAction>
  ui: UiState
  updateUi: (patch: Partial<UiState>) => void
  actions: StudioActions
  dirty: boolean
  savedLabel: string
  revisions: StudioRevisionSummary[]
  notice: string | null
  showNotice: (message: string | null) => void
  playheadElRef: RefObject<HTMLDivElement | null>
  mobilePlayheadElRef: RefObject<HTMLDivElement | null>
  /** Live playhead position in beats, readable without waiting for a render. */
  playheadBeatsRef: RefObject<number>
  /** The phone timeline registers its playhead follower here; studio paint() calls it on every tick. */
  mobilePlayheadSyncRef: RefObject<((beats: number, pxPerBeat: number) => void) | null>
  timeDisplayElRef: RefObject<HTMLSpanElement | null>
  mobileTimeDisplayElRef: RefObject<HTMLSpanElement | null>
  /** The dimmed ".0" tenths of the phone timecode, painted separately from the seconds. */
  mobileTimeTenthsElRef: RefObject<HTMLSpanElement | null>
  getAudio: () => StudioAudio
  recorder: VoiceRecorder
  engine: AutoPitchEngine
}

export const StudioContext = createContext<StudioContextValue | null>(null)

export function useStudio(): StudioContextValue {
  const value = useContext(StudioContext)
  if (!value) throw new Error("useStudio must be used inside <Studio>")
  return value
}
