import fs from "node:fs"
import path from "node:path"
import Link from "next/link"
import type { CSSProperties } from "react"
import "../../app/(home)/bandlab-home.css"
import "./bandlab-phone.css"
import "./settings-phone.css"
import { initialsOf, mediaUrl } from "@/lib/format"
import type { Profile, ProfileStats } from "@/lib/types"
import { SettingsPhoneForm } from "./settings-phone-form"

const ROOT_CLASS =
  "bandlab-phone-page bandlab-settings-phone media-tab-default-experiment-enabled nav-bar-visible state-settings-profile"

const PAGE_STYLE = { "--download-app-banner-height": "0px" } as CSSProperties

function navBarMarkup(): string {
  return fs.readFileSync(path.join(process.cwd(), "components", "bandlab", "pages", "nav-bar.html"), "utf8")
}

/** Phone (iPhone) Settings, built to sit inside the captured BandLab phone chrome. */
export function BandlabSettingsPhone({
  userId,
  email,
  profile,
  stats,
}: {
  userId: string
  email: string
  profile: Profile
  stats: ProfileStats
}) {
  const avatar = mediaUrl(profile.avatar_url)

  return (
    <div className={ROOT_CLASS} data-theme="light" style={PAGE_STYLE}>
      <main className="main-landing-1">
        <div className="view-main">
          <header className="settings-phone-header">
            <h1 className="settings-phone-title">Settings</h1>
            <Link href="/profile" className="settings-phone-header-avatar" aria-label="View your profile">
              {avatar ? (
                <img src={avatar} alt="" className="settings-phone-header-avatar-img" />
              ) : (
                <span aria-hidden="true">{initialsOf(profile.display_name)}</span>
              )}
            </Link>
          </header>
          <SettingsPhoneForm userId={userId} email={email} profile={profile} stats={stats} />
        </div>
      </main>
      <div dangerouslySetInnerHTML={{ __html: navBarMarkup() }} />
    </div>
  )
}
