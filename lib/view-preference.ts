// Shared between the server (device detection) and the browser (preview switch).
export const DEVICE_VIEW_COOKIE = "bandlab-device-view"
export const DEVICE_VIEW_MAX_AGE = 60 * 60 * 24 * 365

// The iPhone captures lay themselves out with BandLab's own max-width: 767.9375px
// rules, so the preview stops before an iPad (768px): phones, the v0 preview panel
// and narrow desktop windows get the iPhone pages, iPad and desktop keep the desktop ones.
export const PHONE_PREVIEW_QUERY = "(max-width: 639px)"

export type DeviceView = "iphone" | "desktop"
/** `auto-iphone` is written by the width watcher, never by an explicit click. */
export type DevicePreference = DeviceView | "auto-iphone"

export function parseDevicePreference(value: string | null | undefined): DevicePreference | null {
  return value === "iphone" || value === "desktop" || value === "auto-iphone" ? value : null
}
