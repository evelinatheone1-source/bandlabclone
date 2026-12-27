import type { Metadata } from "next"
import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { SettingsForm } from "@/components/app/settings-form"
import { BandlabSettingsPhone } from "@/components/bandlab/settings-phone-page"
import { getProfile, getStats } from "@/lib/data"
import { isPhoneUserAgent } from "@/lib/device"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Settings" }

export default async function SettingsPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  const profile = await getProfile(user.id)
  if (!profile) redirect("/auth/login")

  const stats = await getStats(user.id)

  const requestHeaders = await headers()
  if (isPhoneUserAgent(requestHeaders.get("user-agent"))) {
    return <BandlabSettingsPhone userId={user.id} email={user.email ?? ""} profile={profile} stats={stats} />
  }

  return (
    <div className="mx-auto max-w-[760px] px-4 pt-6 sm:px-6">
      <div className="mb-5">
        <h1 className="text-[24px] font-semibold leading-8 tracking-[-0.02em] text-fg">Settings</h1>
        <p className="mt-0.5 text-[13px] text-fg-2">Manage your public profile and account security.</p>
      </div>
      <SettingsForm
        userId={user.id}
        email={user.email ?? ""}
        profile={profile}
        stats={stats}
      />
    </div>
  )
}
