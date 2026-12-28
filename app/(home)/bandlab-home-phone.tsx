import fs from "node:fs"
import path from "node:path"
import type { CSSProperties } from "react"
import "./bandlab-home.css"
import "./bandlab-home-phone.css"

// Classes the capture carried on <body>; the page puts them on its root element.
const PHONE_CLASS =
  "bandlab-home-phone media-tab-default-experiment-enabled state-discover-hotnow nav-bar-visible"

const PHONE_STYLE = { "--download-app-banner-height": "0px" } as CSSProperties

/** BandLab's phone Home (Discover › Hot Now) from its captured markup. */
export function BandlabHomePhone() {
  const phoneMarkup = fs.readFileSync(
    path.join(process.cwd(), "app", "(home)", "bandlab-home-phone.html"),
    "utf8",
  )

  return (
    <div
      className={PHONE_CLASS}
      data-theme="light"
      style={PHONE_STYLE}
      dangerouslySetInnerHTML={{ __html: phoneMarkup }}
    />
  )
}
