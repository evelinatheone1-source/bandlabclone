import { cookies, headers } from "next/headers"
import { DEVICE_VIEW_COOKIE, parseDevicePreference, type DevicePreference } from "./view-preference"

// Phones get the iPhone layout; desktop and iPad keep the desktop one.
// iPadOS reports itself as a Mac in Safari, and iPad user agents contain "iPad",
// so both are excluded from the phone match.
const PHONE_USER_AGENT = /iPhone|iPod|Windows Phone|IEMobile|Opera Mini|BlackBerry|Android.+Mobile/i

export function isPhoneUserAgent(userAgent: string | null | undefined): boolean {
  if (!userAgent || /iPad/i.test(userAgent)) return false
  return PHONE_USER_AGENT.test(userAgent)
}

export type DeviceContext = {
  /** True when the pages should render the iPhone (phone) layouts. */
  phone: boolean
  /** Choice saved from the preview switch; null follows the device and viewport. */
  preference: DevicePreference | null
  /** True on real phone browsers, where the preview switch is never shown. */
  realPhone: boolean
}

export async function getDeviceContext(): Promise<DeviceContext> {
  const [requestHeaders, cookieStore] = await Promise.all([headers(), cookies()])
  const realPhone = isPhoneUserAgent(requestHeaders.get("user-agent"))
  const preference = parseDevicePreference(cookieStore.get(DEVICE_VIEW_COOKIE)?.value)

  const phone =
    preference === "iphone" || preference === "auto-iphone"
      ? true
      : preference === "desktop"
        ? false
        : realPhone

  return { phone, preference, realPhone }
}
