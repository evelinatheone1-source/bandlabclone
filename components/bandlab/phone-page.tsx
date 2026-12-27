import fs from "node:fs"
import path from "node:path"
import type { CSSProperties } from "react"
import "../../app/(home)/bandlab-home.css"
import "./bandlab-phone.css"

export type PhonePageName = "feed" | "library" | "profile" | "notifications"

// Classes each capture carried on <body>; the page puts them on its root element.
const ROOT_CLASS: Record<PhonePageName, string> = {
  feed: "media-tab-default-experiment-enabled nav-bar-visible state-feed-trending",
  library: "media-tab-default-experiment-enabled nav-bar-visible state-library-projects-songs",
  profile: "media-tab-default-experiment-enabled nav-bar-visible state-user-feed",
  notifications: "media-tab-default-experiment-enabled nav-bar-visible state-notifications-activities",
}

const PAGE_STYLE = { "--download-app-banner-height": "0px" } as CSSProperties

/** A BandLab phone page (Feed, Library, Profile, Notifications) from its captured markup. */
export function BandlabPhonePage({ name }: { name: PhonePageName }) {
  const markup = fs.readFileSync(
    path.join(process.cwd(), "components", "bandlab", "pages", `${name}.html`),
    "utf8",
  )

  return (
    <div
      className={`bandlab-phone-page ${ROOT_CLASS[name]}`}
      data-theme="light"
      style={PAGE_STYLE}
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  )
}
