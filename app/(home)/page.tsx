import type { Metadata, Viewport } from "next"
import { headers } from "next/headers"
import { isPhoneUserAgent } from "@/lib/device"
import { BandlabHomeDesktop } from "./bandlab-home-desktop"
import { BandlabHomePhone } from "./bandlab-home-phone"

export const metadata: Metadata = {
  title: "Home",
  description: "Discover Hot Now on BandLab - Make Music Online.",
}

// BandLab's phone page lays the feed out edge to edge and pads its tab bar with env(safe-area-inset-bottom).
export const viewport: Viewport = {
  viewportFit: "cover",
}

export default async function HomePage() {
  const requestHeaders = await headers()

  return isPhoneUserAgent(requestHeaders.get("user-agent")) ? <BandlabHomePhone /> : <BandlabHomeDesktop />
}
