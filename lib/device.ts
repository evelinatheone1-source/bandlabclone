// Phones get the iPhone layout; desktop and iPad keep the desktop one.
// iPadOS reports itself as a Mac in Safari, and iPad user agents contain "iPad",
// so both are excluded from the phone match.
const PHONE_USER_AGENT = /iPhone|iPod|Windows Phone|IEMobile|Opera Mini|BlackBerry|Android.+Mobile/i

export function isPhoneUserAgent(userAgent: string | null | undefined): boolean {
  if (!userAgent || /iPad/i.test(userAgent)) return false
  return PHONE_USER_AGENT.test(userAgent)
}
