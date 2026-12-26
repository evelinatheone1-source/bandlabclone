"use client"

import { useMemo, useState } from "react"
import { cn } from "@/lib/utils"
import { IconX } from "./icons"
import { useStudio } from "./studio-context"

interface ShortcutItem {
  label: string
  keys: string[]
}

interface ShortcutGroup {
  name: string
  items: ShortcutItem[]
}

const SHORTCUT_GROUPS: ShortcutGroup[] = [
  {
    name: "Edit",
    items: [
      { label: "Slice Region", keys: ["S"] },
      { label: "Quantize Note", keys: ["Q"] },
      { label: "Move Playhead / Note", keys: ["← or", "→"] },
      { label: "Transpose Note by 1 Semitone", keys: ["↑ or", "↓"] },
      { label: "Transpose Note by 12 Semitones", keys: ["Shift ↑ or", "↓"] },
      { label: "Delete", keys: ["Backspace or", "Delete"] },
      { label: "Copy", keys: ["⌘ C"] },
      { label: "Paste", keys: ["⌘ V"] },
      { label: "Cut Region / Note", keys: ["⌘ X"] },
      { label: "Select All Regions / Note", keys: ["⌘ A"] },
      { label: "Undo", keys: ["⌘ Z"] },
      { label: "Redo", keys: ["⌘ Shift Z"] },
      { label: "Duplicate Region / Note", keys: ["⌥ Drag"] },
    ],
  },
  {
    name: "Tools",
    items: [
      { label: "Toggle Automation", keys: ["A"] },
      { label: "Toggle Cycle", keys: ["C"] },
      { label: "Toggle Velocity Mode", keys: ["V"] },
      { label: "Toggle Musical Typing", keys: ["⌘ K"] },
      { label: "Mute Track", keys: ["Shift M"] },
      { label: "Solo Track", keys: ["Shift S"] },
      { label: "Add Track", keys: ["Shift T"] },
      { label: "Duplicate Track", keys: ["Shift D"] },
      { label: "Delete Track", keys: ["Shift Delete"] },
      { label: "Collapse all Tracks", keys: ["⌥ Click"] },
    ],
  },
  {
    name: "View",
    items: [
      { label: "Toggle BandLab Sounds Browser", keys: ["L"] },
      { label: "Zoom Out", keys: ["⌘ -"] },
      { label: "Zoom In", keys: ["⌘ +"] },
      { label: "MIDI Editor Vertical Zoom", keys: ["⌥ - or", "+"] },
      { label: "Toggle Shortcuts Tab", keys: ["⌘ /"] },
    ],
  },
  {
    name: "Transport",
    items: [
      { label: "Play / Stop", keys: ["Space"] },
      { label: "Pause / Play from Start of Track / Cycle", keys: ["Shift Space"] },
      { label: "Record / Stop Recording", keys: ["R"] },
      { label: "Set Playhead to Beginning of Project", keys: ["Enter or", "Return"] },
    ],
  },
  {
    name: "Settings",
    items: [
      { label: "Toggle Metronome", keys: ["M"] },
      { label: "Toggle Snap to Grid", keys: ["G"] },
      { label: "Disable Snap to Grid / Turn on Note Insert Mode", keys: ["⌘ Hold"] },
      { label: "Arm Automation Recording", keys: ["Shift A"] },
    ],
  },
  {
    name: "Project",
    items: [{ label: "Save Revision", keys: ["⌘ S"] }],
  },
  {
    name: "Special",
    items: [
      { label: "Previous / Next Sounds Preview", keys: ["↑ or", "↓"] },
      { label: "Add automation point to selection", keys: ["Shift Click"] },
      { label: "Set start time in Sampler", keys: ["⌘ Click"] },
      { label: "Set end time in Sampler", keys: ["⌘ Double click"] },
      { label: "Fine tune Effect parameter", keys: ["Shift Drag"] },
      { label: "Collapse all Effects", keys: ["⌥ Click"] },
    ],
  },
]

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="rounded border border-line-2 bg-elev px-1.5 py-0.5 text-[11px] font-medium leading-4 text-fg">
      {children}
    </kbd>
  )
}

export function ShortcutsFlyout() {
  const { actions } = useStudio()
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState<string | null>(null)

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase()
    return SHORTCUT_GROUPS.filter((group) => !category || group.name === category)
      .map((group) => ({
        ...group,
        items: q
          ? group.items.filter(
              (item) =>
                item.label.toLowerCase().includes(q) ||
                item.keys.some((key) => key.toLowerCase().includes(q)),
            )
          : group.items,
      }))
      .filter((group) => group.items.length > 0)
  }, [query, category])

  return (
    <div
      role="dialog"
      aria-label="Keyboard Shortcuts"
      className="absolute bottom-16 right-3 z-[60] flex max-h-[calc(100%-9rem)] w-[420px] flex-col overflow-hidden rounded-lg border border-line bg-panel shadow-[0_12px_40px_rgba(0,0,0,0.6)]"
    >
      <header className="flex shrink-0 items-center justify-between gap-2 px-4 pb-2 pt-3">
        <h2 className="text-[16px] font-semibold leading-6 text-fg">Keyboard Shortcuts</h2>
        <button
          type="button"
          aria-label="Close shortcuts"
          onClick={actions.toggleShortcuts}
          className="flex size-7 items-center justify-center rounded-full text-fg-2 transition-colors hover:bg-elev-2 hover:text-fg"
        >
          <IconX size={16} />
        </button>
      </header>

      <div className="flex shrink-0 flex-col gap-2.5 px-4 pb-3">
        <input
          type="search"
          aria-label="Search shortcuts"
          placeholder="Search shortcuts"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="h-8 w-full rounded-lg bg-elev px-3 text-[14px] text-fg outline-none placeholder:text-fg-3 focus-visible:ring-1 focus-visible:ring-ring"
        />
        <div className="flex flex-wrap gap-1.5">
          {SHORTCUT_GROUPS.map((group) => (
            <button
              key={group.name}
              type="button"
              aria-pressed={category === group.name}
              onClick={() => setCategory((current) => (current === group.name ? null : group.name))}
              className={cn(
                "flex h-7 items-center rounded-full px-2.5 text-[12px] font-medium transition-colors",
                category === group.name
                  ? "bg-elev-3 text-fg"
                  : "bg-elev text-fg-2 hover:bg-elev-2 hover:text-fg",
              )}
            >
              {group.name}
            </button>
          ))}
        </div>
      </div>

      <div className="studio-scroll min-h-0 flex-1 overflow-y-auto px-4 pb-4">
        {groups.length === 0 ? (
          <p className="py-6 text-center text-[14px] text-fg-3">No shortcuts match your search</p>
        ) : (
          groups.map((group) => (
            <section key={group.name} className="mb-4 last:mb-0">
              <h3 className="mb-1.5 text-[14px] font-medium leading-5 text-fg">{group.name}</h3>
              <ul className="flex flex-col">
                {group.items.map((item) => (
                  <li
                    key={item.label}
                    className="flex items-center justify-between gap-3 rounded px-1 py-1.5 transition-colors hover:bg-elev"
                  >
                    <span className="text-[13px] leading-5 text-fg-2">{item.label}</span>
                    <span className="flex shrink-0 items-center gap-1">
                      {item.keys.map((key, index) => {
                        const match = key.match(/^(.*)\sor$/)
                        return (
                          <span key={key} className="flex items-center gap-1">
                            {match ? (
                              <>
                                <Kbd>{match[1]}</Kbd>
                                <span className="text-[12px] text-fg-3">or</span>
                              </>
                            ) : (
                              <Kbd>{key}</Kbd>
                            )}
                            {index === item.keys.length - 1 ? null : null}
                          </span>
                        )
                      })}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
      </div>
    </div>
  )
}
