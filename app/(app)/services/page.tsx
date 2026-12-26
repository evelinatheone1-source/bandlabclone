import type { Metadata } from "next"
import Link from "next/link"
import { MembershipBanner } from "@/components/app/membership-banner"
import { SiteFooter } from "@/components/app/site-footer"
import { IconBoost, IconChevronRight, IconGlobe, IconStar, IconVerified } from "@/components/app/icons"
import { SERVICES, type Service } from "@/lib/music-data"

export const metadata: Metadata = {
  title: "Artist services",
  description: "Boost your tracks, distribute your music, find opportunities and get verified on BandLab.",
}

const ICONS = {
  boost: IconBoost,
  distribution: IconGlobe,
  opportunities: IconStar,
  verified: IconVerified,
}

const ACTIONS: Record<Service["id"], { href: string; label: string }> = {
  boost: { href: "/feed", label: "Pick a post to boost" },
  distribution: { href: "/studio", label: "Finish a track first" },
  opportunities: { href: "/feed", label: "Meet creators in your genre" },
  verified: { href: "/profile", label: "Polish your profile" },
}

export default function ServicesPage() {
  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 py-5 md:px-6 md:py-6">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_292px]">
        <div className="flex min-w-0 flex-col gap-6">
          <header className="flex flex-col gap-1">
            <p className="text-[13px] font-semibold text-fg-3">Dashboard</p>
            <h1 className="text-balance text-[26px] font-semibold leading-8 tracking-[-0.02em] text-fg md:text-[30px]">
              Artist services
            </h1>
            <p className="max-w-xl text-pretty text-[14px] leading-6 text-fg-2">
              Tools that help you get heard, get discovered and grow your audience — built right into BandLab.
            </p>
          </header>

          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {SERVICES.map((service) => {
              const Icon = ICONS[service.id]
              const action = ACTIONS[service.id]
              return (
                <li key={service.id} id={service.id} className="scroll-mt-24">
                  <article className="flex h-full flex-col gap-3 rounded-2xl border border-line bg-ink p-5">
                    <span className="flex size-11 items-center justify-center rounded-2xl bg-panel text-fg">
                      <Icon size={20} />
                    </span>
                    <h2 className="text-[17px] font-semibold leading-6 text-fg">{service.title}</h2>
                    <p className="text-[13px] leading-5 text-fg-2">{service.blurb}</p>
                    <p className="text-[13px] leading-5 text-fg-3">{service.detail}</p>
                    <div className="mt-auto flex flex-col gap-2 pt-2">
                      <Link
                        href={action.href}
                        className="inline-flex items-center gap-1 self-start text-[13px] font-semibold text-fg hover:underline"
                      >
                        {service.cta}
                        <IconChevronRight size={13} />
                      </Link>
                      <span className="text-[12px] leading-4 text-fg-3">Next step: {action.label}</span>
                    </div>
                  </article>
                </li>
              )
            })}
          </ul>

        </div>

        <aside className="flex min-w-0 flex-col gap-4">
          <MembershipBanner />
        </aside>
      </div>

      <SiteFooter />
    </div>
  )
}
