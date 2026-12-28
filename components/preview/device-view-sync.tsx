"use client"

import { usePathname, useRouter } from "next/navigation"
import { useEffect } from "react"
import {
  DEVICE_VIEW_COOKIE,
  DEVICE_VIEW_MAX_AGE,
  PHONE_PREVIEW_QUERY,
  type DevicePreference,
} from "@/lib/view-preference"

function readPreference(): string | null {
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${DEVICE_VIEW_COOKIE}=([^;]*)`))
  return match ? decodeURIComponent(match[1]) : null
}

function writePreference(value: "auto-iphone" | null) {
  const cookie = `${DEVICE_VIEW_COOKIE}=${value ?? ""}; Path=/; SameSite=None; Secure`
  document.cookie =
    value === null ? `${cookie}; Max-Age=0` : `${cookie}; Max-Age=${DEVICE_VIEW_MAX_AGE}`
}

// Keeps a desktop browser on the iPhone layouts while its viewport is phone-sized
// (the v0 preview panel, a narrow window) and back on the desktop layouts once it widens.
// Explicit switch choices ("iphone" / "desktop") are never overridden here.
export function DeviceViewSync({
  preference,
  realPhone,
}: {
  preference: DevicePreference | null
  realPhone: boolean
}) {
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    if (realPhone || preference === "desktop") return
    const phoneSized = window.matchMedia(PHONE_PREVIEW_QUERY)

    const sync = () => {
      const current = readPreference()
      if (phoneSized.matches) {
        if (current === null) {
          writePreference("auto-iphone")
          // Only refresh when the cookie actually stuck, so a blocked cookie cannot loop.
          if (readPreference() === "auto-iphone") router.refresh()
        }
      } else if (current === "auto-iphone" || current === "iphone") {
        writePreference(null)
        if (readPreference() === null) router.refresh()
      }
    }

    sync()
    phoneSized.addEventListener("change", sync)
    return () => phoneSized.removeEventListener("change", sync)
  }, [pathname, preference, realPhone, router])

  return null
}
