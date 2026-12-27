import fs from "node:fs"
import path from "node:path"
import type { CSSProperties } from "react"
import "./bandlab-home.css"

// BandLab's desktop/iPad Home page (bandlab.com/discover, Hot Now), copied as-is from the captured markup.
const homeMarkup = fs.readFileSync(path.join(process.cwd(), "app", "(home)", "bandlab-home.html"), "utf8")

// Attributes the captured markup had on <body>; the page puts them on its root element.
const BODY_CLASS = "media-tab-default-experiment-enabled nav-bar-visible state-discover-hotnow scrolled"

const BODY_STYLE: CSSProperties = {
  display: "block",
  position: "static",
  width: 1180,
  height: 688,
  minWidth: 320,
  flexDirection: "row",
  backgroundColor: "rgb(240, 243, 245)",
  color: "rgb(34, 37, 41)",
  fontFamily: "Combining Diacritical Marks, BandLab Sans, sans-serif, Apple Color Emoji, Segoe UI Emoji",
  fontSize: 16,
  fontWeight: 400,
  border: "0px none rgb(34, 37, 41)",
  opacity: 1,
  overflow: "visible",
}

export function BandlabHomeDesktop() {
  return (
    <div
      className={`bandlab-home-root ${BODY_CLASS}`}
      data-theme="light"
      style={BODY_STYLE}
      dangerouslySetInnerHTML={{ __html: homeMarkup }}
    />
  )
}
