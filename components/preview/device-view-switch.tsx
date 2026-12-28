"use client"

import { Monitor, Smartphone } from "lucide-react"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import { PHONE_PREVIEW_QUERY } from "@/lib/view-preference"

// Lets a desktop browser flip between the desktop pages and the iPhone preview.
// Real phones never see it, and neither does a wide desktop window already on the desktop pages.
export function DeviceViewSwitch({ phone, realPhone }: { phone: boolean; realPhone: boolean }) {
  const pathname = usePathname()
  const [narrow, setNarrow] = useState(false)
  const [href, setHref] = useState(`/api/device-view?view=${phone ? "desktop" : "iphone"}`)

  useEffect(() => {
    if (realPhone) return
    const phoneSized = window.matchMedia(PHONE_PREVIEW_QUERY)
    const update = () => setNarrow(phoneSized.matches)
    update()
    phoneSized.addEventListener("change", update)
    return () => phoneSized.removeEventListener("change", update)
  }, [realPhone])

  useEffect(() => {
    const next = encodeURIComponent(window.location.pathname + window.location.search)
    setHref(`/api/device-view?view=${phone ? "desktop" : "iphone"}&next=${next}`)
  }, [phone, pathname])

  if (realPhone || pathname.startsWith("/auth")) return null
  if (!phone && !narrow) return null

  const label = phone ? "Desktop view" : "iPhone preview"
  const ariaLabel = `Switch to ${phone ? "the desktop view" : "iPhone preview"}`

  return (
    <a
      href={href}
      aria-label={ariaLabel}
      title={ariaLabel}
      className="group fixed top-1/2 right-0 z-[100] flex -translate-y-1/2 items-center gap-1.5 rounded-l-full bg-[#16181c]/90 py-2 pr-2 pl-2.5 text-white shadow-[0_4px_18px_rgba(0,0,0,0.35)] ring-1 ring-white/20 backdrop-blur transition-colors hover:bg-[#22252b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16181c]"
    >
      {phone ? <Monitor size={15} aria-hidden="true" /> : <Smartphone size={15} aria-hidden="true" />}
      <span className="max-w-0 overflow-hidden text-[12px] leading-4 font-semibold whitespace-nowrap opacity-0 transition-all duration-200 group-hover:max-w-40 group-hover:opacity-100 group-focus-visible:max-w-40 group-focus-visible:opacity-100">
        {label}
      </span>
    </a>
  )
}
