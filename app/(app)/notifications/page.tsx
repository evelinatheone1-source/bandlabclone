import type { Metadata } from "next"
import { headers } from "next/headers"
import Link from "next/link"
import { redirect } from "next/navigation"
import { IconBell, IconHeart, IconComment } from "@/components/app/icons"
import { BandlabPhonePage } from "@/components/bandlab/phone-page"
import { MarkReadButton } from "@/components/app/mark-read-button"
import { Avatar, Card, CardTitle, EmptyState } from "@/components/app/ui"
import { getNotifications, getProfile } from "@/lib/data"
import { isPhoneUserAgent } from "@/lib/device"
import { timeAgo } from "@/lib/format"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Notifications" }

export default async function NotificationsPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  const profile = await getProfile(user.id)
  if (!profile) redirect("/auth/login")

  const requestHeaders = await headers()
  if (isPhoneUserAgent(requestHeaders.get("user-agent"))) return <BandlabPhonePage name="notifications" />

  const notifications = await getNotifications(profile)
  const unread = notifications.filter((item) => item.unread).length

  return (
    <div className="mx-auto max-w-[760px] px-4 pt-6 sm:px-6">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold leading-8 tracking-[-0.02em] text-fg">Notifications</h1>
          <p className="mt-0.5 text-[13px] text-fg-2">
            {notifications.length === 0
              ? "Likes, comments and new followers will appear here."
              : unread > 0
                ? `${unread} unread`
                : "You're all caught up."}
          </p>
        </div>
        {unread > 0 ? <MarkReadButton /> : null}
      </div>

      <Card>
        <CardTitle>Activity</CardTitle>
        {notifications.length > 0 ? (
          <ul className="flex flex-col gap-1">
            {notifications.map((item) => (
              <li
                key={item.id}
                className={
                  item.unread
                    ? "flex items-start gap-3 rounded-xl bg-panel px-3 py-3"
                    : "flex items-start gap-3 rounded-xl px-3 py-3"
                }
              >
                <Link href={`/u/${item.actor.username}`} className="mt-0.5 shrink-0">
                  <Avatar profile={item.actor} size={36} />
                </Link>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] leading-5 text-fg">
                    <Link href={`/u/${item.actor.username}`} className="font-semibold hover:underline">
                      {item.actor.display_name}
                    </Link>{" "}
                    {item.text}
                  </p>
                  {item.context ? (
                    <p className="mt-0.5 truncate text-[12px] text-fg-2">&ldquo;{item.context}&rdquo;</p>
                  ) : null}
                  <p className="mt-0.5 text-[11px] text-fg-3">{timeAgo(item.createdAt)}</p>
                </div>
                <span
                  className="mt-1 flex size-7 shrink-0 items-center justify-center rounded-full bg-ink text-fg-2"
                  aria-hidden="true"
                >
                  {item.type === "follow" ? (
                    <IconBell size={14} />
                  ) : item.type === "comment" ? (
                    <IconComment size={14} />
                  ) : (
                    <IconHeart size={14} />
                  )}
                </span>
                {item.unread ? (
                  <span className="sr-only">Unread</span>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={<IconBell size={20} />}
            title="No notifications yet"
            description="When someone likes your track, comments on your post or follows you, it shows up here."
          />
        )}
      </Card>
    </div>
  )
}
