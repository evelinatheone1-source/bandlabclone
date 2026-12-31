"use client"

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import {
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Mic,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Share,
  SlidersHorizontal,
  Sparkles,
  Star,
  Trash2,
  X,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useStudio } from "../studio-context"
import { FxSlider, FxValueBox, PresetCover, FX_INPUT } from "./fx-controls"
import { FX_TABS, presetsForTab, type FxPreset, type FxTabId } from "./fx-presets"
import type { FxLibraryApi, FxShareResult } from "./fx-library"
import { DeletePresetDialog, EditDetailsDialog, PromptDialog, ShareLinkDialog } from "./preset-dialogs"

function MenuItem({
  icon,
  label,
  onSelect,
  destructive,
}: {
  icon: ReactNode
  label: string
  onSelect: () => void
  destructive?: boolean
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onSelect}
      className={cn(
        "flex h-11 w-full items-center gap-3.5 px-4 text-left text-[17px] leading-6 font-medium active:bg-white/10",
        destructive ? "text-brand" : "text-fg",
      )}
    >
      <span aria-hidden="true" className="flex size-6 shrink-0 items-center justify-center">
        {icon}
      </span>
      <span className="truncate">{label}</span>
    </button>
  )
}

function LibraryEmptyState({ tab, query, searching }: { tab: FxTabId; query: string; searching: boolean }) {
  const copy = searching
    ? { title: `No presets match “${query.trim()}”`, body: "Try another preset name or author." }
    : tab === "favorites"
      ? { title: "No favorites yet", body: "Open a preset’s … menu and choose Add to Favorites." }
      : tab === "mine"
        ? { title: "No presets yet", body: "Tap Build to start from a description, or Create to build one by hand." }
        : { title: "Nothing here yet", body: "New community presets will land here soon." }
  return (
    <div className="flex min-h-[180px] flex-col items-center justify-center gap-1.5 px-6 text-center">
      <Star aria-hidden="true" size={26} className="text-fg-4" />
      <p className="text-[15px] font-semibold text-fg">{copy.title}</p>
      <p className="max-w-[260px] text-[13px] leading-5 text-fg-2">{copy.body}</p>
    </div>
  )
}

type LibraryDialog = "refine" | "generate" | "details" | "delete" | null

export function MobilePresetLibrary({
  fx,
  tab,
  onTabChange,
  onClose,
  onOpenChain,
  startDialog = null,
  onStartDialogConsumed,
}: {
  fx: FxLibraryApi
  tab: FxTabId
  onTabChange: (tab: FxTabId) => void
  onClose: () => void
  onOpenChain: (presetId: string) => void
  /** Opens the refine prompt straight away, e.g. when the chain editor's AI button sent the user here. */
  startDialog?: "refine" | null
  onStartDialogConsumed: () => void
}) {
  const { doc } = useStudio()
  const active = fx.active
  const track = doc.tracks.find((item) => item.id === doc.selectedTrackId) ?? doc.tracks[0]
  const title = track ? track.name || (track.kind === "voice" ? "Voice/Audio Copy" : "Track FX") : "Voice/Audio Copy"

  const [menuOpen, setMenuOpen] = useState(false)
  const [dialog, setDialog] = useState<LibraryDialog>(startDialog)
  const [shareLink, setShareLink] = useState<FxShareResult | null>(null)
  const [selecting, setSelecting] = useState(false)
  const [marked, setMarked] = useState<string[]>([])
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState("")

  const tabsRef = useRef<HTMLDivElement | null>(null)
  const tabRefs = useRef<Partial<Record<FxTabId, HTMLButtonElement | null>>>({})
  const searchRef = useRef<HTMLInputElement | null>(null)

  const list = useMemo(() => {
    const base = presetsForTab(fx.library, tab)
    const needle = query.trim().toLowerCase()
    if (!needle) return base
    return base.filter(
      (preset) => preset.name.toLowerCase().includes(needle) || preset.author.toLowerCase().includes(needle),
    )
  }, [fx.library, tab, query])

  const hasNewPresets = useMemo(() => fx.library.presets.some((preset) => preset.isNew), [fx.library])

  useEffect(() => {
    if (startDialog) onStartDialogConsumed()
  }, [startDialog, onStartDialogConsumed])

  useEffect(() => {
    const scroller = tabsRef.current
    const button = tabRefs.current[tab]
    if (!scroller || !button) return
    const target = button.offsetLeft - scroller.clientWidth / 2 + button.clientWidth / 2
    scroller.scrollTo({ left: Math.max(0, target), behavior: "smooth" })
  }, [tab])

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus()
  }, [searchOpen])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || dialog || shareLink) return
      if (menuOpen) {
        setMenuOpen(false)
        return
      }
      if (selecting) {
        setSelecting(false)
        setMarked([])
        return
      }
      onClose()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [dialog, shareLink, menuOpen, selecting, onClose])

  const openChain = () => {
    setMenuOpen(false)
    onOpenChain(fx.startEditing(active.id))
  }

  const createPreset = () => {
    setMenuOpen(false)
    const preset = fx.create()
    onOpenChain(preset.id)
  }

  const sharePreset = () => {
    setMenuOpen(false)
    void fx.share(active.id).then((result) => {
      if (result && !result.ok) setShareLink(result)
    })
  }

  const startRefine = (prompt: string) => {
    fx.refine(fx.startEditing(active.id), prompt)
  }

  const toggleSearch = () => {
    if (searchOpen) {
      setSearchOpen(false)
      setQuery("")
    } else {
      setSearchOpen(true)
    }
  }

  const toggleMarked = (id: string) => {
    setMarked((previous) => (previous.includes(id) ? previous.filter((item) => item !== id) : [...previous, id]))
  }

  const onCardPress = (preset: FxPreset) => {
    if (selecting) {
      toggleMarked(preset.id)
      return
    }
    setMenuOpen(false)
    fx.selectPreset(preset.id)
  }

  const markedPresets = marked
    .map((id) => fx.library.presets.find((preset) => preset.id === id))
    .filter((preset): preset is FxPreset => Boolean(preset))
  const canDeleteMarked = markedPresets.length > 0 && markedPresets.every((preset) => preset.mine)

  const deleteMarked = () => {
    fx.remove(markedPresets.filter((preset) => preset.mine).map((preset) => preset.id))
    setMarked([])
    setSelecting(false)
  }

  const cancelSelecting = () => {
    setMarked([])
    setSelecting(false)
  }

  return (
    <section
      role="region"
      aria-label={`Effects presets for ${title}`}
      className="absolute inset-x-0 top-6 bottom-0 z-40 flex flex-col bg-ink"
    >
      <div className="flex shrink-0 items-center gap-2 pr-2 pl-4 pt-1.5">
        <h2 className="flex min-w-0 flex-1 items-center gap-2 text-[17px] leading-6 font-semibold text-fg">
          <Mic size={19} aria-hidden="true" className="shrink-0 text-brand" />
          <span className="truncate">{title}</span>
        </h2>
        <button
          type="button"
          aria-label="Close presets"
          title="Close"
          onClick={onClose}
          className="flex size-11 shrink-0 items-center justify-center rounded-full text-fg-2 active:bg-white/10"
        >
          <X size={26} aria-hidden="true" />
        </button>
      </div>

      {searchOpen ? (
        <div className="shrink-0 px-4 pb-1">
          <div className="relative">
            <Search
              size={17}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-fg-3"
            />
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search presets"
              aria-label="Search presets"
              maxLength={60}
              className={cn(FX_INPUT, "h-10 pr-3 pl-9 text-[14px]")}
            />
          </div>
        </div>
      ) : null}

      <div
        ref={tabsRef}
        role="tablist"
        aria-label="Preset collections"
        className="relative flex shrink-0 gap-6 overflow-x-auto px-5 pt-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {FX_TABS.map((item) => {
          const selected = tab === item.id
          const favorites = item.id === "favorites"
          return (
            <button
              key={item.id}
              ref={(node) => {
                tabRefs.current[item.id] = node
              }}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-label={favorites ? "Favorites" : undefined}
              onClick={() => {
                onTabChange(item.id)
                setMenuOpen(false)
              }}
              className={cn(
                "relative flex shrink-0 items-center gap-1 pb-2.5 text-[17px] leading-6 font-semibold whitespace-nowrap transition-colors",
                selected ? "text-fg" : "text-fg-2 active:text-fg",
              )}
            >
              {favorites ? (
                <Star size={24} aria-hidden="true" className={cn("mb-0.5", selected && "fill-fg")} />
              ) : (
                item.label
              )}
              {item.id === "new" && hasNewPresets ? (
                <span aria-hidden="true" className="ml-0.5 size-[6px] self-start rounded-full bg-blue" />
              ) : null}
              {selected ? (
                <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[3px] rounded-full bg-fg" />
              ) : null}
            </button>
          )
        })}
        <span aria-hidden="true" className="w-1 shrink-0" />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-4">
        {list.length > 0 ? (
          <div className="grid grid-cols-3 gap-x-[28px] gap-y-[18px] pb-4">
            {list.map((preset) => {
              const isActive = preset.id === active.id
              const isMarked = marked.includes(preset.id)
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={selecting ? isMarked : isActive}
                  aria-label={`${preset.name} by ${preset.author}${preset.isNew ? ", new" : ""}`}
                  onClick={() => onCardPress(preset)}
                  className="flex min-w-0 flex-col items-stretch text-center active:opacity-80"
                >
                  <span
                    className={cn(
                      "relative block aspect-square w-full overflow-hidden rounded-[15px] bg-panel-2",
                      !selecting && isActive && "ring-2 ring-fg ring-offset-[3px] ring-offset-ink",
                    )}
                  >
                    <PresetCover src={preset.cover} className="size-full" />
                    {preset.isNew ? (
                      <span className="absolute top-1.5 right-1.5 rounded-full bg-blue px-2 py-[3px] text-[11px] leading-none font-semibold text-white">
                        New
                      </span>
                    ) : null}
                    {!selecting && preset.favorite ? (
                      <Star
                        size={15}
                        aria-hidden="true"
                        className="absolute bottom-1.5 left-1.5 fill-fg text-fg drop-shadow-[0_1px_3px_rgba(0,0,0,0.65)]"
                      />
                    ) : null}
                    {selecting ? (
                      <span
                        className={cn(
                          "absolute top-1.5 left-1.5 flex size-6 items-center justify-center rounded-full border-2",
                          isMarked ? "border-fg bg-fg text-ink" : "border-white/80 bg-black/35 text-transparent",
                        )}
                      >
                        <Check size={13} strokeWidth={3.5} aria-hidden="true" />
                      </span>
                    ) : null}
                  </span>
                  <span className="mt-2 line-clamp-2 min-h-[34px] text-[13px] leading-[17px] font-medium text-fg-2">
                    {preset.name}
                  </span>
                </button>
              )
            })}
          </div>
        ) : (
          <LibraryEmptyState tab={tab} query={query} searching={searchOpen && query.trim().length > 0} />
        )}
      </div>

      <div className="relative shrink-0 px-4 pt-1">
        {selecting ? (
          <div className="rounded-[18px] bg-panel-2 px-4 py-3.5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[17px] leading-6 font-semibold text-fg">
                {marked.length === 0 ? "Select presets" : `${marked.length} selected`}
              </p>
              <button
                type="button"
                onClick={cancelSelecting}
                className="shrink-0 rounded-full bg-white/10 px-4 py-1.5 text-[13px] font-semibold text-fg active:bg-white/20"
              >
                Done
              </button>
            </div>
            <button
              type="button"
              disabled={!canDeleteMarked}
              onClick={deleteMarked}
              className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-full bg-brand text-[15px] font-semibold text-onbrand active:opacity-85 disabled:opacity-40"
            >
              <Trash2 size={17} aria-hidden="true" />
              Delete{marked.length > 0 ? ` (${marked.length})` : ""}
            </button>
            <p className="mt-2 text-center text-[12px] leading-4 text-fg-3">
              {marked.length > 0 && !canDeleteMarked
                ? "Community presets can’t be deleted."
                : "Only presets in My Presets can be deleted."}
            </p>
          </div>
        ) : (
          <>
            <section
              aria-label="Selected preset"
              className="relative overflow-hidden rounded-[18px] bg-panel-2 p-3"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(80%_130%_at_88%_0%,rgba(194,215,242,0.16),transparent_62%)]"
              />
              <div className="relative flex items-center gap-3">
                <PresetCover src={active.cover} className="size-[58px] shrink-0 rounded-[13px]" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[18px] leading-6 font-medium text-fg">{active.name}</p>
                  <p className="truncate text-[15px] leading-5 text-fg-2">By {active.author}</p>
                </div>
                <div className="-mr-1.5 flex shrink-0 items-center">
                  <button
                    type="button"
                    aria-label="Refine with prompt"
                    title="Refine With Prompt"
                    onClick={() => {
                      setMenuOpen(false)
                      setDialog("refine")
                    }}
                    className="flex size-10 items-center justify-center rounded-full text-fg-2 active:bg-white/10"
                  >
                    <Sparkles size={21} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Edit FX chain"
                    title="Edit FX Chain"
                    onClick={openChain}
                    className="flex size-10 items-center justify-center rounded-full text-fg-2 active:bg-white/10"
                  >
                    <SlidersHorizontal size={21} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Preset menu"
                    title="More"
                    aria-haspopup="menu"
                    aria-expanded={menuOpen}
                    onClick={() => setMenuOpen((open) => !open)}
                    className="flex size-10 items-center justify-center rounded-full text-fg-2 active:bg-white/10"
                  >
                    <MoreHorizontal size={23} aria-hidden="true" />
                  </button>
                </div>
              </div>
              <div className="relative mt-3 flex items-center gap-2.5">
                <Crown size={17} aria-hidden="true" className="shrink-0 fill-amber text-amber" />
                <span className="text-[15px] leading-5 font-medium text-fg">Blend</span>
                <FxSlider
                  label="Blend"
                  value={active.blend}
                  min={0}
                  max={100}
                  step={1}
                  onChange={(blend) => fx.setBlend(active.id, blend, `fx-blend-${active.id}`)}
                  className="min-w-0 flex-1"
                />
                <FxValueBox className="h-7 min-w-[52px] text-[14px]">{active.blend} %</FxValueBox>
              </div>
            </section>

            <div className="flex items-center gap-2.5 pt-2.5 pb-3">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false)
                  setDialog("generate")
                }}
                className="flex h-11 min-w-0 flex-1 items-center justify-center gap-2 rounded-full bg-panel-2 px-3 text-[16px] font-semibold text-fg active:bg-elev-3"
              >
                <Sparkles size={19} aria-hidden="true" />
                Build
                <span className="rounded-[6px] bg-blue px-1.5 py-0.5 text-[12px] leading-none font-bold text-white">
                  NEW
                </span>
              </button>
              <button
                type="button"
                onClick={createPreset}
                className="flex h-11 min-w-0 flex-1 items-center justify-center gap-2 rounded-full bg-panel-2 px-3 text-[16px] font-semibold text-fg active:bg-elev-3"
              >
                <Plus size={20} aria-hidden="true" />
                Create
              </button>
              <button
                type="button"
                aria-label={searchOpen ? "Close search" : "Search presets"}
                aria-pressed={searchOpen}
                title="Search"
                onClick={toggleSearch}
                className={cn(
                  "flex size-11 shrink-0 items-center justify-center rounded-full bg-panel-2 text-fg active:bg-elev-3",
                  searchOpen && "bg-elev-3",
                )}
              >
                <Search size={20} aria-hidden="true" />
              </button>
            </div>
          </>
        )}

        {menuOpen ? (
          <>
            <div aria-hidden="true" className="fixed inset-0 z-[41]" onClick={() => setMenuOpen(false)} />
            <div
              role="menu"
              aria-label={`${active.name} options`}
              className="absolute right-2 bottom-full z-[42] max-h-[60dvh] w-[250px] max-w-[calc(100%-16px)] overflow-y-auto overscroll-contain rounded-[22px] border border-line bg-panel-2/75 pb-1.5 shadow-[0_24px_60px_rgba(0,0,0,0.55)] backdrop-blur-2xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              <p className="truncate px-4 pt-3.5 pb-1.5 text-[15px] leading-5 font-medium text-fg-3">{active.name}</p>
              <MenuItem
                icon={<Sparkles size={20} />}
                label="Refine With Prompt"
                onSelect={() => {
                  setMenuOpen(false)
                  setDialog("refine")
                }}
              />
              <MenuItem icon={<SlidersHorizontal size={20} />} label="Edit FX Chain" onSelect={openChain} />
              <MenuItem
                icon={<Star size={20} className={active.favorite ? "fill-current" : undefined} />}
                label={active.favorite ? "Remove from Favorites" : "Add to Favorites"}
                onSelect={() => {
                  setMenuOpen(false)
                  fx.toggleFavorite(active.id)
                }}
              />
              <MenuItem icon={<Share size={20} />} label="Share" onSelect={sharePreset} />
              <MenuItem
                icon={<Copy size={20} />}
                label="Duplicate"
                onSelect={() => {
                  setMenuOpen(false)
                  fx.duplicate(active.id)
                }}
              />
              {active.mine ? (
                <MenuItem
                  icon={<Pencil size={20} />}
                  label="Edit Details"
                  onSelect={() => {
                    setMenuOpen(false)
                    setDialog("details")
                  }}
                />
              ) : null}
              <MenuItem
                icon={<CheckCircle2 size={20} />}
                label="Select Multiple…"
                onSelect={() => {
                  setMenuOpen(false)
                  setMarked([])
                  setSelecting(true)
                }}
              />
              {active.mine ? (
                <MenuItem
                  destructive
                  icon={<Trash2 size={20} />}
                  label="Delete"
                  onSelect={() => {
                    setMenuOpen(false)
                    setDialog("delete")
                  }}
                />
              ) : null}
            </div>
          </>
        ) : null}
      </div>

      {dialog === "refine" ? (
        <PromptDialog
          title="Refine With Prompt"
          description={`Describe how “${active.name}” should sound. The FX chain and Blend update to match your prompt.`}
          submitLabel="Refine"
          placeholder="e.g. Warmer and brighter, with less reverb"
          onSubmit={startRefine}
          onClose={() => setDialog(null)}
        />
      ) : null}
      {dialog === "generate" ? (
        <PromptDialog
          title="Build from a description"
          description="Describe the voice you want and Bunnify assembles matching real FX into a chain, saved straight to My Presets."
          submitLabel="Build"
          submittingLabel="Generating…"
          placeholder="e.g. Dreamy R&B vocal with shimmer"
          onSubmit={(prompt) => {
            fx.generate(prompt)
            onTabChange("mine")
          }}
          onClose={() => setDialog(null)}
        />
      ) : null}
      {dialog === "details" ? (
        <EditDetailsDialog
          preset={active}
          onSave={(details) => fx.updateDetails(active.id, details)}
          onClose={() => setDialog(null)}
        />
      ) : null}
      {dialog === "delete" ? (
        <DeletePresetDialog
          preset={active}
          onConfirm={() => fx.remove([active.id])}
          onClose={() => setDialog(null)}
        />
      ) : null}
      {shareLink ? (
        <ShareLinkDialog name={shareLink.name} url={shareLink.url} onClose={() => setShareLink(null)} />
      ) : null}
    </section>
  )
}
