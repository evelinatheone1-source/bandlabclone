"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useRef, useState, type FormEvent, type SVGProps } from "react"
import { cn } from "@/lib/utils"
import { signOut } from "@/lib/auth-actions"
import type { Profile } from "@/lib/types"
import { SoufleeWordmark } from "@/components/brand/souflee-wordmark"
import {
  IconBell,
  IconEdit,
  IconFeed,
  IconFeedFilled,
  IconHome,
  IconHomeFilled,
  IconLibrary,
  IconLibraryFilled,
  IconPlus,
  IconSearch,
  IconX,
} from "./icons"
import { Avatar } from "./ui"

type IconComponent = (props: SVGProps<SVGSVGElement> & { size?: number }) => React.JSX.Element

const NAV: { href: string; label: string; Icon: IconComponent; ActiveIcon: IconComponent }[] = [
  { href: "/", label: "Home", Icon: IconHome, ActiveIcon: IconHomeFilled },
  { href: "/feed", label: "Feed", Icon: IconFeed, ActiveIcon: IconFeedFilled },
  { href: "/library", label: "Library", Icon: IconLibrary, ActiveIcon: IconLibraryFilled },
]

function isActivePath(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`)
}

function SearchForm({ autoFocus, onSubmitted }: { autoFocus?: boolean; onSubmitted?: () => void }) {
  const router = useRouter()
  const [query, setQuery] = useState("")
  const id = autoFocus ? "site-search-mobile" : "site-search"

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = query.trim()
    if (!trimmed) return
    router.push(`/feed?q=${encodeURIComponent(trimmed)}`)
    onSubmitted?.()
  }

  return (
    <form role="search" onSubmit={submit} className="relative w-full">
      <label htmlFor={id} className="sr-only">
        Search SoufLee &amp; BandLab
      </label>
      <input
        id={id}
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search posts, tracks, artists"
        autoComplete="off"
        autoFocus={autoFocus}
        className="h-10 w-full rounded-full bg-panel pl-10 pr-9 text-[14px] text-fg outline-none transition-colors placeholder:text-fg-3 focus-visible:bg-elev focus-visible:ring-1 focus-visible:ring-ring [&::-webkit-search-cancel-button]:hidden"
      />
      <IconSearch size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-fg-3" />
      {query ? (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => setQuery("")}
          className="absolute right-1.5 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-fg-3 transition-colors hover:bg-elev-2 hover:text-fg"
        >
          <IconX size={14} />
        </button>
      ) : null}
    </form>
  )
}

function AccountMenu({ profile }: { profile: Profile }) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false)
    }
    const onPointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false)
    }
    window.addEventListener("keydown", onKeyDown)
    window.addEventListener("pointerdown", onPointerDown)
    return () => {
      window.removeEventListener("keydown", onKeyDown)
      window.removeEventListener("pointerdown", onPointerDown)
    }
  }, [open])

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label="Account menu"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="rounded-full p-0.5 ring-2 ring-transparent transition-shadow hover:ring-line-2"
      >
        <Avatar profile={profile} size={32} />
      </button>
      {open ? (
        <div
          role="menu"
          aria-label="Account"
          className="app-rise absolute right-0 top-11 z-40 w-60 rounded-2xl border border-line bg-ink p-2 shadow-xl"
        >
          <div className="border-b border-line px-3 pb-2.5 pt-2">
            <p className="truncate text-[13px] font-semibold text-fg">{profile.display_name}</p>
            <p className="truncate text-[12px] text-fg-2">@{profile.username}</p>
          </div>
          <Link
            role="menuitem"
            href="/profile"
            onClick={() => setOpen(false)}
            className="mt-1.5 flex h-9 items-center rounded-lg px-3 text-[13px] font-medium text-fg transition-colors hover:bg-elev"
          >
            Your profile
          </Link>
          <Link
            role="menuitem"
            href="/settings"
            onClick={() => setOpen(false)}
            className="flex h-9 items-center gap-2 rounded-lg px-3 text-[13px] font-medium text-fg transition-colors hover:bg-elev"
          >
            <IconEdit size={15} />
            Settings
          </Link>
          <form action={signOut}>
            <button
              role="menuitem"
              type="submit"
              className="mt-1 flex h-9 w-full items-center rounded-lg px-3 text-left text-[13px] font-medium text-brand transition-colors hover:bg-elev"
            >
              Sign out
            </button>
          </form>
        </div>
      ) : null}
    </div>
  )
}

export function TopBar({ profile, unread }: { profile: Profile; unread: number }) {
  const pathname = usePathname()
  const [searchOpen, setSearchOpen] = useState(false)

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-ink/95 backdrop-blur supports-[backdrop-filter]:bg-ink/90">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center gap-1.5 px-3 sm:gap-2 sm:px-5">
        <Link href="/" aria-label="SoufLee & BandLab home" className="mr-1 flex shrink-0 items-center text-fg">
          <SoufleeWordmark size="md" label="SoufLee & BandLab home" />
        </Link>

        <div className="hidden w-[260px] shrink-0 xl:block">
          <SearchForm />
        </div>

        <nav aria-label="Primary" className="ml-1 hidden items-center gap-1 md:flex">
          {NAV.map((item) => {
            const active = isActivePath(pathname, item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-10 items-center gap-2 rounded-full px-3 text-[14px] font-medium transition-colors",
                  active ? "bg-panel text-fg" : "text-fg-2 hover:bg-elev hover:text-fg",
                )}
              >
                {active ? <item.ActiveIcon size={20} /> : <item.Icon size={20} />}
                <span className="hidden lg:inline">{item.label}</span>
                <span className="sr-only lg:hidden">{item.label}</span>
              </Link>
            )
          })}
        </nav>

        <div className="flex-1" />

        <div className="flex items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            aria-label="Search"
            aria-expanded={searchOpen}
            onClick={() => setSearchOpen((value) => !value)}
            className={cn(
              "flex size-9 items-center justify-center rounded-full transition-colors xl:hidden",
              searchOpen ? "bg-elev-2 text-fg" : "text-fg-2 hover:bg-elev-2 hover:text-fg",
            )}
          >
            {searchOpen ? <IconX size={18} /> : <IconSearch size={18} />}
          </button>
          <Link
            href="/notifications"
            aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
            className="relative flex size-9 items-center justify-center rounded-full text-fg-2 transition-colors hover:bg-elev-2 hover:text-fg"
          >
            <IconBell size={20} />
            {unread > 0 ? (
              <span
                aria-hidden="true"
                className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-semibold leading-none text-onbrand"
              >
                {unread > 9 ? "9+" : unread}
              </span>
            ) : null}
          </Link>
          <AccountMenu profile={profile} />
          <Link
            href="/studio"
            className="ml-0.5 flex h-9 items-center gap-1.5 rounded-full bg-brand pl-2.5 pr-3 text-[13px] font-semibold text-onbrand transition-opacity hover:opacity-90"
          >
            <IconPlus size={15} />
            <span className="hidden sm:inline">Create</span>
            <span className="sr-only sm:hidden">Create in Studio</span>
          </Link>
        </div>
      </div>

      {searchOpen ? (
        <div className="border-t border-line bg-ink px-3 py-2 sm:px-5 xl:hidden">
          <SearchForm autoFocus onSubmitted={() => setSearchOpen(false)} />
        </div>
      ) : null}

      <nav
        aria-label="Primary mobile"
        className="no-scrollbar flex h-11 items-center gap-1 overflow-x-auto border-t border-line px-3 md:hidden"
      >
        {NAV.map((item) => {
          const active = isActivePath(pathname, item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition-colors",
                active ? "bg-panel text-fg" : "text-fg-2 hover:bg-elev hover:text-fg",
              )}
            >
              {active ? <item.ActiveIcon size={18} /> : <item.Icon size={18} />}
              {item.label}
            </Link>
          )
        })}
      </nav>
    </header>
  )
}
