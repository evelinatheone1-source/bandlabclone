"use client"

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react"
import { cn } from "@/lib/utils"
import { useStudio } from "./studio-context"
import { MobileIconCloud } from "./mobile-icons"

const MENU_ID = "studio-share-menu"

function IconPublish({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="8.6" />
      <path d="M3.6 12h16.8" />
      <path d="M12 3.4c2.3 2.4 3.5 5.3 3.5 8.6S14.3 18.2 12 20.6C9.7 18.2 8.5 15.3 8.5 12S9.7 5.8 12 3.4z" />
    </svg>
  )
}

function IconSave({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 15.4V4.6" />
      <path d="M8.2 8.2L12 4.4l3.8 3.8" />
      <path d="M4.6 14.2v3.6c0 1.2 1 2.2 2.2 2.2h10.4c1.2 0 2.2-1 2.2-2.2v-3.6" />
    </svg>
  )
}

export function ShareMenu() {
  const { ui, actions, updateUi } = useStudio()
  const [open, setOpen] = useState(false)
  const buttonRef = useRef<HTMLButtonElement | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)

  const close = useCallback((restoreFocus = false) => {
    setOpen(false)
    if (restoreFocus) buttonRef.current?.focus()
  }, [])

  useEffect(() => {
    if (ui.recording || ui.publishOpen) setOpen(false)
  }, [ui.recording, ui.publishOpen])

  useEffect(() => {
    if (!open) return
    const frame = requestAnimationFrame(() => {
      menuRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]:not(:disabled)')?.focus()
    })
    return () => cancelAnimationFrame(frame)
  }, [open])

  const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(
      menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)') ?? [],
    )
    if (event.key === "Escape" || event.key === "Tab") {
      event.preventDefault()
      close(true)
      return
    }
    if (items.length === 0) return
    const current = items.indexOf(document.activeElement as HTMLButtonElement)
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault()
      const step = event.key === "ArrowDown" ? 1 : -1
      items[(current + step + items.length) % items.length]?.focus()
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault()
      items[event.key === "Home" ? 0 : items.length - 1]?.focus()
    }
  }

  const handleSave = () => {
    close()
    actions.save()
  }

  const handlePublish = () => {
    close()
    updateUi({ publishOpen: true })
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label="Save or publish"
        title={ui.saving ? "Saving..." : "Save or publish"}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? MENU_ID : undefined}
        disabled={ui.saving || ui.recording || ui.publishOpen}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          "absolute top-[64.8px] right-[6px] flex size-11 shrink-0 items-center justify-center rounded-full text-fg active:bg-white/10 disabled:opacity-50",
          ui.saving && "animate-pulse",
        )}
      >
        <MobileIconCloud size={19} />
      </button>

      {open ? (
        <>
          <div aria-hidden="true" className="fixed inset-0 z-[80]" onClick={() => close()} />
          <div
            ref={menuRef}
            id={MENU_ID}
            role="menu"
            aria-label="Save or publish"
            onKeyDown={onMenuKeyDown}
            className="share-menu"
          >
            <button type="button" role="menuitem" className="share-menu-item" onClick={handleSave}>
              <span className="share-menu-icon">
                <IconSave />
              </span>
              <span className="share-menu-label">Save</span>
            </button>
            <button type="button" role="menuitem" className="share-menu-item" onClick={handlePublish}>
              <span className="share-menu-icon">
                <IconPublish />
              </span>
              <span className="share-menu-label">Publish</span>
            </button>
          </div>
        </>
      ) : null}
    </>
  )
}
