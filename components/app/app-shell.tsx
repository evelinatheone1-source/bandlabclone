"use client"

import type { ReactNode } from "react"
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
      <div className="app-theme flex min-h-dvh flex-col bg-ink text-fg">
        <TopBar profile={profile} unread={unread} />
        <main className="flex-1 pb-24">{children}</main>
        <div className="pb-24">
          <SiteFooter />
        </div>
        <GlobalPlayer />
      </div>
    </PlayerProvider>
  )
}
