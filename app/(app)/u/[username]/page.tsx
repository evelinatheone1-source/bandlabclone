import type { Metadata } from "next"
import { headers } from "next/headers"
import { notFound, redirect } from "next/navigation"
import { ProfileView } from "@/components/app/profile-view"
import { BandlabPhonePage } from "@/components/bandlab/phone-page"
import { getProfileByUsername, getProfilePageData } from "@/lib/data"
import { isPhoneUserAgent } from "@/lib/device"
import { createClient } from "@/lib/supabase/server"

export async function generateMetadata({ params }: { params: Promise<{ username: string }> }): Promise<Metadata> {
  const { username } = await params
  const profile = await getProfileByUsername(username)
  if (!profile) return { title: "Artist not found" }
  return {
    title: `${profile.display_name} (@${profile.username})`,
    description: profile.bio ?? `Listen to ${profile.display_name} on BandLab.`,
  }
}

export default async function ArtistPage({
  params,
  searchParams,
}: {
  params: Promise<{ username: string }>
  searchParams: Promise<{ tab?: string }>
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  const { username } = await params
  const data = await getProfilePageData(user.id, username)
  if (!data) notFound()
  if (data.isOwn) redirect("/profile")

  const requestHeaders = await headers()
  if (isPhoneUserAgent(requestHeaders.get("user-agent"))) return <BandlabPhonePage name="profile" />

  const { tab } = await searchParams

  return (
    <ProfileView
      data={data}
      viewerId={user.id}
      tab={tab === "posts" ? "posts" : "music"}
      basePath={`/u/${data.profile.username}`}
    />
  )
}
