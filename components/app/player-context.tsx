"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { mediaUrl } from "@/lib/format"
import type { TrackItem } from "@/lib/types"

export interface PlayerTrack {
  id: string
  title: string
  artistId: string
  artistName: string
  artistUsername: string
  audioUrl: string
  coverUrl: string | null
  durationSeconds: number | null
}

export function toPlayerTrack(track: TrackItem): PlayerTrack | null {
  const audioUrl = mediaUrl(track.audio_path)
  if (!audioUrl) return null
  return {
    id: track.id,
    title: track.title,
    artistId: track.owner_id,
    artistName: track.owner.display_name,
    artistUsername: track.owner.username,
    audioUrl,
    coverUrl: mediaUrl(track.cover_url),
    durationSeconds: track.duration_seconds,
  }
}

interface PlayerContextValue {
  track: PlayerTrack | null
  queue: PlayerTrack[]
  playing: boolean
  position: number
  duration: number
  volume: number
  muted: boolean
  play: (track: PlayerTrack, queue?: PlayerTrack[]) => void
  toggle: () => void
  seek: (seconds: number) => void
  next: () => void
  previous: () => void
  setVolume: (value: number) => void
  toggleMuted: () => void
  isCurrent: (trackId: string) => boolean
  isPlayingTrack: (trackId: string) => boolean
}

const PlayerContext = createContext<PlayerContextValue | null>(null)

export function PlayerProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const queueRef = useRef<PlayerTrack[]>([])
  const indexRef = useRef(-1)

  const [queue, setQueue] = useState<PlayerTrack[]>([])
  const [index, setIndex] = useState(-1)
  const [playing, setPlaying] = useState(false)
  const [position, setPosition] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolumeState] = useState(0.8)
  const [muted, setMuted] = useState(false)

  const load = useCallback((list: PlayerTrack[], nextIndex: number, autoplay: boolean) => {
    const audio = audioRef.current
    const nextTrack = list[nextIndex]
    if (!audio || !nextTrack) return
    queueRef.current = list
    indexRef.current = nextIndex
    setQueue(list)
    setIndex(nextIndex)
    audio.src = nextTrack.audioUrl
    audio.load()
    setPosition(0)
    setDuration(nextTrack.durationSeconds ?? 0)
    if (autoplay) {
      audio.play().catch(() => setPlaying(false))
    }
  }, [])

  useEffect(() => {
    const audio = new Audio()
    audio.preload = "metadata"
    audio.volume = volume
    audioRef.current = audio

    const onTime = () => setPosition(audio.currentTime)
    const onMeta = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) setDuration(audio.duration)
    }
    const onPlay = () => setPlaying(true)
    const onPause = () => setPlaying(false)
    const onEnded = () => {
      const list = queueRef.current
      const current = indexRef.current
      if (!list.length || current < 0) {
        setPlaying(false)
        return
      }
      if (list.length === 1) {
        audio.currentTime = 0
        setPosition(0)
        audio.play().catch(() => setPlaying(false))
        return
      }
      load(list, (current + 1) % list.length, true)
    }

    audio.addEventListener("timeupdate", onTime)
    audio.addEventListener("loadedmetadata", onMeta)
    audio.addEventListener("durationchange", onMeta)
    audio.addEventListener("play", onPlay)
    audio.addEventListener("pause", onPause)
    audio.addEventListener("ended", onEnded)

    return () => {
      audio.removeEventListener("timeupdate", onTime)
      audio.removeEventListener("loadedmetadata", onMeta)
      audio.removeEventListener("durationchange", onMeta)
      audio.removeEventListener("play", onPlay)
      audio.removeEventListener("pause", onPause)
      audio.removeEventListener("ended", onEnded)
      audio.pause()
      audio.removeAttribute("src")
      audioRef.current = null
    }
    // The element is created once; volume changes are pushed in setVolume.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load])

  const play = useCallback(
    (nextTrack: PlayerTrack, nextQueue?: PlayerTrack[]) => {
      const audio = audioRef.current
      if (!audio) return
      const list = nextQueue && nextQueue.length ? nextQueue : [nextTrack]
      const currentTrack = queueRef.current[indexRef.current]
      if (currentTrack && currentTrack.id === nextTrack.id) {
        if (audio.paused) audio.play().catch(() => setPlaying(false))
        else audio.pause()
        return
      }
      const nextIndex = list.findIndex((item) => item.id === nextTrack.id)
      load(list, nextIndex >= 0 ? nextIndex : 0, true)
    },
    [load],
  )

  const toggle = useCallback(() => {
    const audio = audioRef.current
    if (!audio || indexRef.current < 0) return
    if (audio.paused) audio.play().catch(() => setPlaying(false))
    else audio.pause()
  }, [])

  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current
    if (!audio) return
    const max = audio.duration && Number.isFinite(audio.duration) ? audio.duration : (queueRef.current[indexRef.current]?.durationSeconds ?? 0)
    const next = Math.max(0, Math.min(Math.max(0, max - 0.05), seconds))
    audio.currentTime = next
    setPosition(next)
  }, [])

  const step = useCallback(
    (direction: 1 | -1) => {
      const list = queueRef.current
      if (!list.length) return
      const current = indexRef.current
      const nextIndex = ((current < 0 ? 0 : current) + direction + list.length) % list.length
      load(list, nextIndex, true)
    },
    [load],
  )

  const setVolume = useCallback((value: number) => {
    const next = Math.max(0, Math.min(1, value))
    setVolumeState(next)
    const audio = audioRef.current
    if (audio) audio.volume = next
    if (muted && next > 0) {
      setMuted(false)
      if (audio) audio.muted = false
    }
  }, [muted])

  const toggleMuted = useCallback(() => {
    setMuted((prev) => {
      const next = !prev
      if (audioRef.current) audioRef.current.muted = next
      return next
    })
  }, [])

  const current = index >= 0 ? queue[index] ?? null : null

  const value = useMemo<PlayerContextValue>(
    () => ({
      track: current,
      queue,
      playing,
      position,
      duration,
      volume,
      muted,
      play,
      toggle,
      seek,
      next: () => step(1),
      previous: () => step(-1),
      setVolume,
      toggleMuted,
      isCurrent: (trackId: string) => current?.id === trackId,
      isPlayingTrack: (trackId: string) => current?.id === trackId && playing,
    }),
    [current, queue, playing, position, duration, volume, muted, play, toggle, seek, step, setVolume, toggleMuted],
  )

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>
}

export function usePlayer(): PlayerContextValue {
  const context = useContext(PlayerContext)
  if (!context) throw new Error("usePlayer must be used inside PlayerProvider")
  return context
}
