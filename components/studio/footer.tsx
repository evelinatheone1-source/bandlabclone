"use client"

import { useMemo } from "react"
import { DsButton, SegmentedControl, type SegmentedControlOption } from "./official"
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

export function StudioFooter() {
  const { ui, actions } = useStudio()

  const bottomTabs = useMemo<(SegmentedControlOption & { id: BottomTab })[]>(
    () => [
      { id: "autopitch", label: "AutoPitch™", icon: <IconAutoPitch size={12} /> },
      { id: "effects", label: "Effects", icon: <IconFx size={12} /> },
      { id: "editor", label: "Editor", icon: <IconSliders size={12} /> },
    ],
    [],
  )

  const sideTabs = useMemo<(SegmentedControlOption & { id: SideTab })[]>(
    () => [
      { id: "lyrics", label: "Lyrics/Notes", icon: <IconLyrics size={12} /> },
      {
        id: "loops",
        label: (
          <IconBandlabSounds
            size={16}
            style={{ width: 104, height: 16 }}
            className="block"
          />
        ),
        ariaLabel: "BandLab Sounds",
        title: "Toggle BandLab Sounds Browser (L)",
      },
      { id: "beats", label: "Beats", icon: <IconBeats size={12} />, title: "Toggle BandLab Beats Browser" },
    ],
    [],
  )

  const activeBottomTab: string = ui.panelOpen ? ui.bottomTab : ""

  return (
    <footer className="mix-editor-footer">
      <SegmentedControl
        ariaLabel="Track panel tabs"
        options={bottomTabs}
        value={activeBottomTab}
        idPrefix="mix-editor-footer"
        onChange={(id) => {
          const tab = id as BottomTab
          if (ui.panelOpen && ui.bottomTab === tab) actions.closePanel()
          else actions.openPanel(tab)
        }}
      />

      <div className="flex items-center gap-2">
        <SegmentedControl
          ariaLabel="Side panels"
          options={sideTabs}
          value={ui.sideTab ?? ""}
          idPrefix="mix-editor-footer"
          onChange={(id) => actions.setSideTab(id as SideTab)}
        />
        <DsButton
          color="tertiary"
          size="compact"
          title="Toggle Shortcuts Tab (⌘ + /)"
          aria-expanded={ui.shortcutsOpen}
          onClick={actions.toggleShortcuts}
          icon={<IconCommand size={12} />}
        >
          Shortcuts
        </DsButton>
      </div>
    </footer>
  )
}
