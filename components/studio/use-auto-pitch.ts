"use client"

import { useSyncExternalStore } from "react"
import type { AutoPitchEngine } from "@/src/audio/autopitch/AutoPitchEngine"
import { INITIAL_AUTOPITCH_SNAPSHOT } from "@/src/audio/autopitch/AutoPitchEngine"
import type { AutoPitchSnapshot } from "@/src/audio/autopitch/types"

const getServerSnapshot = () => INITIAL_AUTOPITCH_SNAPSHOT

/** Subscribes a component to the live AutoPitch engine snapshot. */
export function useAutoPitch(engine: AutoPitchEngine): AutoPitchSnapshot {
  return useSyncExternalStore(engine.subscribe, engine.getSnapshot, getServerSnapshot)
}
