import type { Metadata, Viewport } from "next"
import Link from "next/link"
import { getDeviceContext } from "@/lib/device"
import { createClient } from "@/lib/supabase/server"
import { BandlabHomeDesktop } from "./bandlab-home-desktop"
import { BandlabHomePhone } from "./bandlab-home-phone"

export const metadata: Metadata = {
  title: "Home",
  description: "Discover Hot Now on Bunnify - Make Music Online.",
}

// BandLab's phone page lays the feed out edge to edge and pads its tab bar with env(safe-area-inset-bottom).
export const viewport: Viewport = {
  viewportFit: "cover",
}

const ACCOUNT_BAR: React.CSSProperties = {
  position: "fixed",
  top: "max(12px, env(safe-area-inset-top))",
  right: 12,
  zIndex: 60,
  display: "flex",
  alignItems: "center",
  gap: 8,
  fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif",
}

const LOGIN_LINK: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  height: 36,
  padding: "0 14px",
  borderRadius: 9999,
  background: "#ffffff",
  color: "#222529",
  fontSize: 14,
  fontWeight: 600,
  textDecoration: "none",
  boxShadow: "0 2px 8px rgba(0, 0, 0, 0.16)",
}

const SIGNUP_LINK: React.CSSProperties = {
  ...LOGIN_LINK,
  background: "#00c37d",
  color: "#ffffff",
}

export default async function HomePage() {
  const device = await getDeviceContext()
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  return (
    <>
      {device.phone ? <BandlabHomePhone /> : <BandlabHomeDesktop />}
      {!user ? (
        <nav aria-label="Account" style={ACCOUNT_BAR}>
          <Link href="/auth/login" style={LOGIN_LINK}>
            Log in
          </Link>
          <Link href="/auth/sign-up" style={SIGNUP_LINK}>
            Sign up
          </Link>
        </nav>
      ) : null}
    </>
  )
}
