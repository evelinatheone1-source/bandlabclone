"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Crown, Search, Star } from "lucide-react"
import { cn } from "@/lib/utils"
import { FX_CATEGORIES, FX_EFFECTS, type FxCategory } from "./fx-presets"
import { FxPreview } from "./fx-preview"

export function MobileEffectCatalog({
  onCancel,
  onPick,
  favorites,
  onToggleFavorite,
}: {
  onCancel: () => void
  onPick: (effectId: string) => void
  favorites: string[]
  onToggleFavorite: (effectId: string) => void
}) {
  const [category, setCategory] = useState<FxCategory>("Recommended")
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState("")
  const searchRef = useRef<HTMLInputElement | null>(null)
  const categoriesRef = useRef<HTMLDivElement | null>(null)
  const categoryRefs = useRef<Partial<Record<FxCategory, HTMLButtonElement | null>>>({})

  const needle = query.trim().toLowerCase()
  const searching = searchOpen && needle.length > 0

  const effects = useMemo(() => {
    if (searching) {
      return FX_EFFECTS.filter(
        (effect) =>
          effect.name.toLowerCase().includes(needle) ||
          effect.type.toLowerCase().includes(needle) ||
          effect.description.toLowerCase().includes(needle),
      )
    }
    return FX_EFFECTS.filter((effect) => effect.categories.includes(category))
  }, [category, needle, searching])

  const heading = searching ? `Results for “${query.trim()}”` : category

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      if (searchOpen) {
        setSearchOpen(false)
        setQuery("")
        return
      }
      onCancel()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [searchOpen, onCancel])

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus()
  }, [searchOpen])

  useEffect(() => {
    const scroller = categoriesRef.current
    const button = categoryRefs.current[category]
    if (!scroller || !button) return
    const target = button.offsetLeft - scroller.clientWidth / 2 + button.clientWidth / 2
    scroller.scrollTo({ left: Math.max(0, target), behavior: "smooth" })
  }, [category])

  const toggleSearch = () => {
    if (searchOpen) {
      setSearchOpen(false)
      setQuery("")
    } else {
      setSearchOpen(true)
    }
  }

  return (
    <section
      role="region"
      aria-label="Effect catalog"
      className="absolute inset-0 z-[65] flex flex-col bg-ink text-fg"
    >
      <header className="grid shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 pt-4">
        <button
          type="button"
          onClick={onCancel}
          className="justify-self-start rounded-full px-2 py-2 text-[16px] leading-6 font-medium text-fg active:bg-white/10"
        >
          Cancel
        </button>
        <h1 className="text-[18px] leading-6 font-semibold text-fg">Effects</h1>
        <button
          type="button"
          aria-label={searchOpen ? "Close search" : "Search effects"}
          aria-pressed={searchOpen}
          onClick={toggleSearch}
          className="flex size-11 items-center justify-center justify-self-end rounded-full text-fg active:bg-white/10"
        >
          <Search size={23} aria-hidden="true" />
        </button>
      </header>

      {searchOpen ? (
        <div className="shrink-0 px-4 pt-2">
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
              maxLength={60}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search effects"
              aria-label="Search effects"
              className="h-10 w-full rounded-xl bg-panel-2 pr-3 pl-9 text-[14px] text-fg placeholder:text-fg-3 focus-visible:ring-2 focus-visible:ring-white/50 focus-visible:outline-none"
            />
          </div>
        </div>
      ) : (
        <div
          ref={categoriesRef}
          role="tablist"
          aria-label="Effect categories"
          className="relative flex shrink-0 gap-6 overflow-x-auto px-5 pt-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {FX_CATEGORIES.map((item) => {
            const selected = category === item
            return (
              <button
                key={item}
                ref={(node) => {
                  categoryRefs.current[item] = node
                }}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setCategory(item)}
                className={cn(
                  "shrink-0 pb-1 text-[16px] leading-6 font-semibold whitespace-nowrap transition-colors",
                  selected ? "text-fg" : "text-fg-2 active:text-fg",
                )}
              >
                {item}
              </button>
            )
          })}
          <span aria-hidden="true" className="w-1 shrink-0" />
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-5 pb-6">
        <h2 className="text-[17px] leading-6 font-semibold text-fg">{heading}</h2>
        {effects.length > 0 ? (
          <ul className="mt-2 flex flex-col gap-2">
            {effects.map((effect) => {
              const favorite = favorites.includes(effect.id)
              return (
                <li key={effect.id} className="relative rounded-[16px] bg-panel-2">
                  <button
                    type="button"
                    onClick={() => onPick(effect.id)}
                    aria-label={`Add ${effect.name}, ${effect.type}${effect.premium ? ", premium" : ""}`}
                    className="flex w-full items-center gap-3.5 rounded-[16px] p-3.5 text-left active:bg-elev"
                  >
                    <FxPreview kind={effect.preview} size={52} />
                    <span className="min-w-0 flex-1">
                      <span className="block pr-9">
                        <span className="inline-block rounded-full bg-white/10 px-2.5 py-0.5 text-[12px] leading-4 font-medium text-fg-2">
                          {effect.type}
                        </span>
                        <span className="mt-1.5 flex items-center gap-1.5">
                          {effect.premium ? (
                            <Crown size={16} aria-hidden="true" className="shrink-0 fill-amber text-amber" />
                          ) : null}
                          <span className="truncate text-[17px] leading-6 font-semibold text-fg">{effect.name}</span>
                          {effect.premium ? <span className="sr-only">Premium effect</span> : null}
                        </span>
                      </span>
                      <span className="mt-0.5 block text-[13px] leading-[18px] text-fg-2">{effect.description}</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-label={favorite ? `Remove ${effect.name} from favorites` : `Add ${effect.name} to favorites`}
                    aria-pressed={favorite}
                    onClick={() => onToggleFavorite(effect.id)}
                    className="absolute top-2 right-1.5 flex size-10 items-center justify-center rounded-full text-fg active:bg-white/10"
                  >
                    <Star size={21} aria-hidden="true" className={favorite ? "fill-fg" : undefined} />
                  </button>
                </li>
              )
            })}
          </ul>
        ) : (
          <div className="flex min-h-[200px] flex-col items-center justify-center gap-1.5 px-6 text-center">
            <p className="text-[15px] font-semibold text-fg">No effects found</p>
            <p className="max-w-[260px] text-[13px] leading-5 text-fg-2">
              {'Nothing matches “'}
              {query.trim()}
              {'”. Try a different name or type.'}
            </p>
          </div>
        )}
      </div>
    </section>
  )
}
