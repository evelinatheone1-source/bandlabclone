"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import {
  ChevronLeft,
  Copy,
  Crown,
  Headphones,
  Info,
  MoreHorizontal,
  Pencil,
  Plus,
  Share,
  Sparkles,
  Star,
  Trash2,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useStudio } from "../studio-context"
import {
  MobileIconMetronome,
  MobileIconPlay,
  MobileIconRedo,
  MobileIconSkipBack,
  MobileIconSliders,
  MobileIconUndo,
} from "../mobile-icons"
import { FxSlider, FxToggle, FxValueBox, PresetCover } from "./fx-controls"
import { effectDef, formatFxValue } from "./fx-presets"
import type { FxLibraryApi, FxShareResult } from "./fx-library"
import { FxPreview } from "./fx-preview"
import { MobileEffectCatalog } from "./mobile-effect-catalog"
import { DeletePresetDialog, EditDetailsDialog, ShareLinkDialog } from "./preset-dialogs"
import { TRANSPORT_CENTERS } from "./geometry"

function PauseGlyph() {
  return (
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="6" y="4" width="4" height="16" rx="1.2" fill="currentColor" />
      <rect x="14" y="4" width="4" height="16" rx="1.2" fill="currentColor" />
    </svg>
  )
}

function ChainMenuItem({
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
        "flex h-11 w-full items-center gap-3 px-4 text-left text-[16px] leading-6 font-medium active:bg-white/10",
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

export function MobileFxChain({
  fx,
  presetId,
  onBack,
  onRefine,
}: {
  fx: FxLibraryApi
  presetId: string
  onBack: () => void
  onRefine: () => void
}) {
  const { doc, ui, actions, dispatch } = useStudio()
  const preset = fx.library.presets.find((item) => item.id === presetId)

  const [activeItemId, setActiveItemId] = useState<string | null>(preset?.chain[0]?.id ?? null)
  const [infoOpen, setInfoOpen] = useState(false)
  const [catalogOpen, setCatalogOpen] = useState(false)
  const [favoriteEffects, setFavoriteEffects] = useState<string[]>([])
  const [menuOpen, setMenuOpen] = useState(false)
  const [dialog, setDialog] = useState<null | "details" | "delete">(null)
  const [shareLink, setShareLink] = useState<FxShareResult | null>(null)
  const stripRef = useRef<HTMLDivElement | null>(null)
  const tileRefs = useRef<Record<string, HTMLButtonElement | null>>({})

  const scrollTileIntoView = (itemId: string) => {
    const scroller = stripRef.current
    const tile = tileRefs.current[itemId]
    if (!scroller || !tile) return
    const target = tile.offsetLeft - scroller.clientWidth / 2 + tile.clientWidth / 2
    scroller.scrollTo({ left: Math.max(0, target), behavior: "smooth" })
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || catalogOpen || dialog || shareLink) return
      if (menuOpen) {
        setMenuOpen(false)
        return
      }
      onBack()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [catalogOpen, dialog, shareLink, menuOpen, onBack])

  if (!preset) return null

  const activeItem = preset.chain.find((item) => item.id === activeItemId) ?? preset.chain[0] ?? null
  const activeEffect = activeItem ? effectDef(activeItem.effectId) : undefined

  const pickEffect = (effectId: string) => {
    const itemId = fx.addEffect(preset.id, effectId)
    if (itemId) {
      setActiveItemId(itemId)
      setInfoOpen(false)
      window.setTimeout(() => scrollTileIntoView(itemId), 0)
    }
    setCatalogOpen(false)
  }

  const sharePreset = () => {
    setMenuOpen(false)
    void fx.share(preset.id).then((result) => {
      if (result && !result.ok) setShareLink(result)
    })
  }

  const transport: {
    key: string
    label: string
    node: ReactNode
    className: string
    disabled?: boolean
    pressed?: boolean
    onPress?: () => void
  }[] = [
    {
      key: "mixer",
      label: "Mixer is unavailable while editing effects",
      node: <MobileIconSliders size={23} />,
      className: "text-white/25",
      disabled: true,
    },
    {
      key: "undo",
      label: "Undo is unavailable here",
      node: <MobileIconUndo size={20} />,
      className: "text-white/25",
      disabled: true,
    },
    {
      key: "start",
      label: "Go to start",
      node: <MobileIconSkipBack size={18} />,
      className: "text-fg active:bg-white/10",
      onPress: actions.jumpToStart,
    },
    {
      key: "record",
      label: "Recording is unavailable while editing effects",
      node: <span className="size-11 rounded-full bg-brand/30" />,
      className: "",
      disabled: true,
    },
    {
      key: "play",
      label: ui.playing ? "Pause" : "Play",
      node: ui.playing ? <PauseGlyph /> : <MobileIconPlay size={19.7} />,
      className: "text-fg active:bg-white/10",
      onPress: actions.togglePlay,
      pressed: ui.playing,
    },
    {
      key: "redo",
      label: "Redo is unavailable here",
      node: <MobileIconRedo size={20} />,
      className: "text-white/25",
      disabled: true,
    },
    {
      key: "metronome",
      label: doc.metronome ? "Turn metronome off" : "Turn metronome on",
      node: <MobileIconMetronome size={20} />,
      className: cn(doc.metronome ? "text-green" : "text-fg", "active:bg-white/10"),
      onPress: () => dispatch({ type: "TOGGLE_METRONOME" }),
      pressed: doc.metronome,
    },
  ]

  return (
    <section
      role="region"
      aria-label={`FX chain for ${preset.name}`}
      className="absolute inset-0 z-[60] flex flex-col bg-ink text-fg select-none"
    >
      <header className="flex shrink-0 items-center gap-1 px-1.5 pt-3">
        <button
          type="button"
          aria-label="Back to presets"
          title="Back"
          onClick={onBack}
          className="flex size-11 shrink-0 items-center justify-center rounded-full text-fg active:bg-white/10"
        >
          <ChevronLeft size={26} aria-hidden="true" />
        </button>
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <PresetCover src={preset.cover} className="size-8 shrink-0 rounded-[8px]" />
          <h1 className="truncate text-[18px] leading-6 font-semibold text-fg">{preset.name}</h1>
        </div>
        <div className="flex shrink-0 items-center">
          <button
            type="button"
            aria-label="Refine with prompt"
            title="Refine With Prompt"
            onClick={onRefine}
            className="flex size-10 items-center justify-center rounded-full text-fg active:bg-white/10"
          >
            <Sparkles size={21} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={ui.playing ? "Pause listening" : "Listen"}
            aria-pressed={ui.playing}
            title="Listen"
            onClick={actions.togglePlay}
            className={cn(
              "flex size-10 items-center justify-center rounded-full active:bg-white/10",
              ui.playing ? "text-green" : "text-fg",
            )}
          >
            <Headphones size={21} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Preset menu"
            title="More"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
            className="flex size-10 items-center justify-center rounded-full text-fg active:bg-white/10"
          >
            <MoreHorizontal size={23} aria-hidden="true" />
          </button>
        </div>
      </header>

      <div className="mt-2 flex shrink-0 items-center gap-2.5 px-5">
        <Crown size={17} aria-hidden="true" className="shrink-0 fill-amber text-amber" />
        <span className="text-[15px] leading-5 font-medium text-fg">Blend</span>
        <FxSlider
          label="Blend"
          value={preset.blend}
          min={0}
          max={100}
          step={1}
          onChange={(blend) => fx.setBlend(preset.id, blend, `fx-blend-${preset.id}`)}
          className="min-w-0 flex-1"
        />
        <FxValueBox className="h-7 min-w-[54px] text-[14px]">{preset.blend} %</FxValueBox>
      </div>

      <div className="mt-3 flex min-h-0 flex-1 flex-col overflow-hidden rounded-t-[24px] bg-panel">
        <div
          ref={stripRef}
          className="relative flex shrink-0 gap-2 overflow-x-auto px-4 pt-4 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {preset.chain.map((item) => {
            const def = effectDef(item.effectId)
            if (!def) return null
            const active = activeItem?.id === item.id
            return (
              <button
                key={item.id}
                ref={(node) => {
                  tileRefs.current[item.id] = node
                }}
                type="button"
                aria-label={`${def.name} settings`}
                aria-pressed={active}
                onClick={() => {
                  setActiveItemId(item.id)
                  setInfoOpen(false)
                  scrollTileIntoView(item.id)
                }}
                className={cn(
                  "relative shrink-0 rounded-[11px] active:opacity-100",
                  active ? "ring-2 ring-fg ring-offset-2 ring-offset-panel" : "opacity-75",
                )}
              >
                <FxPreview kind={def.preview} size={48} />
                {item.enabled ? null : (
                  <span aria-hidden="true" className="absolute inset-0 rounded-[10px] bg-ink/50" />
                )}
              </button>
            )
          })}
          <button
            type="button"
            aria-label="Add effect"
            title="Add effect"
            onClick={() => setCatalogOpen(true)}
            className="flex size-[48px] shrink-0 items-center justify-center rounded-[11px] border border-line text-fg active:bg-elev"
          >
            <Plus size={22} aria-hidden="true" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-5">
          {activeItem && activeEffect ? (
            <section aria-label={`${activeEffect.name} settings`} className="rounded-[20px] bg-panel-2 p-4">
              <div className="relative flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <FxToggle
                    checked={activeItem.enabled}
                    onChange={() => fx.toggleEffect(preset.id, activeItem.id)}
                    label={`${activeEffect.name} on`}
                  />
                  <button
                    type="button"
                    aria-label={`Info about ${activeEffect.name}`}
                    aria-pressed={infoOpen}
                    title="Info"
                    onClick={() => setInfoOpen((open) => !open)}
                    className={cn(
                      "flex size-9 items-center justify-center rounded-full active:bg-white/10",
                      infoOpen ? "text-fg" : "text-fg-2",
                    )}
                  >
                    <Info size={20} aria-hidden="true" />
                  </button>
                </div>
                <div className="pointer-events-none absolute left-1/2 flex max-w-[54%] -translate-x-1/2 flex-col items-center text-center">
                  <h3 className="max-w-full truncate text-[18px] leading-6 font-semibold text-fg">
                    {activeEffect.name}
                  </h3>
                  <span className="mt-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[12px] leading-4 font-medium text-fg-2">
                    {activeEffect.type}
                  </span>
                </div>
                <button
                  type="button"
                  aria-label={`Delete ${activeEffect.name}`}
                  title="Delete effect"
                  onClick={() => fx.removeEffect(preset.id, activeItem.id)}
                  className="flex size-9 items-center justify-center rounded-full text-fg active:bg-white/10"
                >
                  <Trash2 size={20} aria-hidden="true" />
                </button>
              </div>

              {infoOpen ? (
                <p className="mt-3 rounded-xl bg-white/[0.06] px-3 py-2.5 text-[13px] leading-5 text-fg-2">
                  {activeEffect.description}
                  {activeEffect.premium ? " Premium effect." : ""}
                </p>
              ) : null}

              <div className="mt-5 flex flex-col gap-6">
                {activeEffect.params.map((param) => {
                  const inputId = `fx-param-${activeItem.id}-${param.key}`
                  const value = activeItem.params[param.key] ?? param.defaultValue
                  return (
                    <div key={param.key}>
                      <div className="flex items-center justify-between gap-3">
                        <label htmlFor={inputId} className="text-[16px] leading-5 font-medium text-fg">
                          {param.label}
                        </label>
                        <FxValueBox className="h-9 min-w-[54px] text-[16px]">
                          {formatFxValue(param, value)}
                        </FxValueBox>
                      </div>
                      <FxSlider
                        id={inputId}
                        label={param.label}
                        value={value}
                        min={param.min}
                        max={param.max}
                        step={param.step}
                        disabled={!activeItem.enabled}
                        onChange={(next) =>
                          fx.setParam(
                            preset.id,
                            activeItem.id,
                            param.key,
                            next,
                            `fx-param-${preset.id}-${activeItem.id}-${param.key}`,
                          )
                        }
                        className="mt-3"
                      />
                      {infoOpen ? <p className="mt-2 text-[12px] leading-4 text-fg-3">{param.info}</p> : null}
                    </div>
                  )
                })}
              </div>
            </section>
          ) : (
            <div className="flex min-h-[190px] flex-col items-center justify-center gap-1.5 px-6 text-center">
              <p className="text-[16px] font-semibold text-fg">No effects in this chain</p>
              <p className="max-w-[250px] text-[13px] leading-5 text-fg-2">
                Add effects to shape the sound, then adjust each one here.
              </p>
              <button
                type="button"
                onClick={() => setCatalogOpen(true)}
                className="mt-3 flex h-11 items-center gap-2 rounded-full bg-fg px-5 text-[15px] font-semibold text-ink active:opacity-85"
              >
                <Plus size={18} aria-hidden="true" />
                Add Effect
              </button>
            </div>
          )}
        </div>
      </div>

      <footer
        className="relative shrink-0 bg-ink pt-2"
        style={{ paddingBottom: "max(env(safe-area-inset-bottom), 28px)" }}
      >
        <div className="relative h-11">
          {transport.map((item, index) => (
            <button
              key={item.key}
              type="button"
              aria-label={item.label}
              title={item.label}
              aria-pressed={item.pressed}
              disabled={item.disabled}
              onClick={item.onPress}
              className={cn(
                "absolute top-0 flex size-11 items-center justify-center rounded-full -translate-x-1/2",
                item.className,
              )}
              style={{ left: TRANSPORT_CENTERS[index] }}
            >
              {item.node}
            </button>
          ))}
        </div>
      </footer>

      {menuOpen ? (
        <>
          <div aria-hidden="true" className="fixed inset-0 z-[68]" onClick={() => setMenuOpen(false)} />
          <div
            role="menu"
            aria-label={`${preset.name} options`}
            className="absolute top-[62px] right-2 z-[69] w-[236px] overflow-hidden rounded-[20px] border border-line bg-panel-2/80 pb-1.5 shadow-[0_24px_60px_rgba(0,0,0,0.55)] backdrop-blur-2xl"
          >
            <p className="truncate px-4 pt-3.5 pb-1.5 text-[14px] leading-5 font-medium text-fg-3">{preset.name}</p>
            <ChainMenuItem
              icon={<Star size={19} className={preset.favorite ? "fill-current" : undefined} />}
              label={preset.favorite ? "Remove from Favorites" : "Add to Favorites"}
              onSelect={() => {
                setMenuOpen(false)
                fx.toggleFavorite(preset.id)
              }}
            />
            <ChainMenuItem icon={<Share size={19} />} label="Share" onSelect={sharePreset} />
            <ChainMenuItem
              icon={<Copy size={19} />}
              label="Duplicate"
              onSelect={() => {
                setMenuOpen(false)
                fx.duplicate(preset.id)
              }}
            />
            <ChainMenuItem
              icon={<Pencil size={19} />}
              label="Edit Details"
              onSelect={() => {
                setMenuOpen(false)
                setDialog("details")
              }}
            />
            <ChainMenuItem
              destructive
              icon={<Trash2 size={19} />}
              label="Delete"
              onSelect={() => {
                setMenuOpen(false)
                setDialog("delete")
              }}
            />
          </div>
        </>
      ) : null}

      {catalogOpen ? (
        <MobileEffectCatalog
          onCancel={() => setCatalogOpen(false)}
          onPick={pickEffect}
          favorites={favoriteEffects}
          onToggleFavorite={(effectId) =>
            setFavoriteEffects((previous) =>
              previous.includes(effectId) ? previous.filter((id) => id !== effectId) : [...previous, effectId],
            )
          }
        />
      ) : null}

      {dialog === "details" ? (
        <EditDetailsDialog
          preset={preset}
          onSave={(details) => fx.updateDetails(preset.id, details)}
          onClose={() => setDialog(null)}
        />
      ) : null}
      {dialog === "delete" ? (
        <DeletePresetDialog
          preset={preset}
          onConfirm={() => {
            fx.remove([preset.id])
            onBack()
          }}
          onClose={() => setDialog(null)}
        />
      ) : null}
      {shareLink ? (
        <ShareLinkDialog name={shareLink.name} url={shareLink.url} onClose={() => setShareLink(null)} />
      ) : null}
    </section>
  )
}
