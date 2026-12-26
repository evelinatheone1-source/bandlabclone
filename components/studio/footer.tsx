"use client"

import { cn } from "@/lib/utils"
import {
  IconAutoPitch,
  IconBandlabSounds,
  IconBeats,
  IconCommand,
  IconFx,
  IconLyrics,
  IconSliders,
} from "./icons"
import { useStudio } from "./studio-context"
import type { BottomTab, SideTab } from "./studio-context"

const SEGMENTED = "flex h-8 items-center gap-0.5 rounded-full bg-elev p-0.5"

function SegmentedButton({
  active,
  onClick,
  title,
  pressed,
  children,
}: {
  active: boolean
  onClick: () => void
  title?: string
  pressed?: boolean
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      title={title}
      aria-pressed={pressed ?? active}
      onClick={onClick}
      className={cn(
        "flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[14px] font-medium leading-5 transition-colors",
        active ? "bg-elev-2 text-fg" : "text-fg-2 hover:bg-elev hover:text-fg",
      )}
    >
      {children}
    </button>
  )
}

const BOTTOM_TABS: { id: BottomTab; label: string; Icon: typeof IconAutoPitch }[] = [
  { id: "autopitch", label: "AutoPitch™", Icon: IconAutoPitch },
  { id: "effects", label: "Effects", Icon: IconFx },
  { id: "editor", label: "Editor", Icon: IconSliders },
]

const SIDE_TABS: { id: SideTab; label: string }[] = [
  { id: "lyrics", label: "Lyrics/Notes" },
  { id: "loops", label: "BandLab Sounds" },
  { id: "beats", label: "Beats" },
]

export function StudioFooter() {
  const { ui, actions } = useStudio()

  return (
    <footer className="flex h-[52px] shrink-0 items-center justify-between gap-4 bg-panel px-3">
      <fieldset className={SEGMENTED}>
        <legend className="sr-only">Track panel tabs</legend>
        {BOTTOM_TABS.map((tab) => {
          const active = ui.panelOpen && ui.bottomTab === tab.id
          return (
            <SegmentedButton
              key={tab.id}
              active={active}
              onClick={() => {
                if (active) actions.closePanel()
                else actions.openPanel(tab.id)
              }}
            >
              <tab.Icon size={16} className="shrink-0" />
              {tab.label}
            </SegmentedButton>
          )
        })}
      </fieldset>

      <div className="flex items-center gap-1.5">
        <fieldset className={SEGMENTED}>
          <legend className="sr-only">Side panels</legend>
          {SIDE_TABS.map((tab) => {
            const active = ui.sideTab === tab.id
            return (
              <SegmentedButton
                key={tab.id}
                active={active}
                title={
                  tab.id === "loops"
                    ? "Toggle BandLab Sounds Browser (L)"
                    : tab.id === "beats"
                      ? "Toggle BandLab Beats Browser"
                      : undefined
                }
                onClick={() => actions.setSideTab(tab.id)}
              >
                {tab.id === "lyrics" ? (
                  <>
                    <IconLyrics size={16} className="shrink-0" />
                    {tab.label}
                  </>
                ) : tab.id === "loops" ? (
                  <IconBandlabSounds size={16} className="h-4 w-[104px] shrink-0" />
                ) : (
                  <>
                    <IconBeats size={16} className="shrink-0" />
                    {tab.label}
                  </>
                )}
              </SegmentedButton>
            )
          })}
        </fieldset>

        <button
          type="button"
          title="Toggle Shortcuts Tab (⌘ + /)"
          aria-expanded={ui.shortcutsOpen}
          onClick={actions.toggleShortcuts}
          className={cn(
            "flex h-8 items-center gap-1.5 rounded-full px-3 text-[14px] font-medium transition-colors",
            ui.shortcutsOpen ? "bg-elev-2 text-fg" : "bg-elev text-fg hover:bg-elev-2",
          )}
        >
          <IconCommand size={16} className="shrink-0" />
          Shortcuts
        </button>
      </div>
    </footer>
  )
}
