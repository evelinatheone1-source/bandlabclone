"use client"

import type { ReactNode } from "react"
import { ChristmasScene } from "@/components/christmas/christmas-scene"
import type { Profile } from "@/lib/types"
import { GlobalPlayer } from "./global-player"
import { PlayerProvider } from "./player-context"
import { SiteFooter } from "./site-footer"
import { TopBar } from "./top-bar"

export function AppShell({
  profile,
  unread,
  children,
}: {
  profile: Profile
  unread: number
  children: ReactNode
}) {
  return (
    <PlayerProvider>
      <div className="app-theme relative isolate flex min-h-dvh flex-col bg-ink text-fg">
        <ChristmasScene />
        <TopBar profile={profile} unread={unread} />
        <main className="relative z-10 flex-1 pb-24 pt-12 md:pt-32">{children}</main>
        <div className="relative z-10 pb-24">
          <SiteFooter />
        </div>
        <GlobalPlayer />
      </div>
    </PlayerProvider>
  )
}
