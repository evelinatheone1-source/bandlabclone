import Link from "next/link"
import { cn } from "@/lib/utils"
import { IconBoost, IconChevronRight, IconGlobe, IconStar, IconVerified } from "./icons"
import { Card, CardTitle } from "./ui"

const SERVICES = [
  {
    id: "boost",
    title: "Get your track heard",
    blurb: "Reach out to millions of BandLab users by boosting your music.",
    cta: "Try Boost",
    Icon: IconBoost,
  },
  {
    id: "distribution",
    title: "Go global with Distribution",
    blurb: "Distribute your music to all major streaming platforms.",
    cta: "Try Distribution",
    Icon: IconGlobe,
  },
  {
    id: "opportunities",
    title: "Grow with Opportunities",
    blurb: "Submit your music to land gigs, features, and record deals.",
    cta: "Search opportunities",
    Icon: IconStar,
  },
  {
    id: "verified",
    title: "Stand out with Verified",
    blurb: "Get verified and build credibility with fans and industry.",
    cta: "Get verified",
    Icon: IconVerified,
  },
]

export function ArtistServices({ className }: { className?: string }) {
  return (
    <Card className={cn("p-5", className)}>
      <CardTitle>Artist services</CardTitle>
      <ul className="flex flex-col gap-4">
        {SERVICES.map(({ id, title, blurb, cta, Icon }) => (
          <li key={id} className="flex gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-panel text-fg">
              <Icon size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold leading-5 text-fg">{title}</p>
              <p className="mt-0.5 text-[12px] leading-5 text-fg-2">{blurb}</p>
              <Link
                href={`/services#${id}`}
                className="mt-1 inline-flex items-center gap-0.5 text-[12px] font-semibold text-fg hover:underline"
              >
                {cta}
                <IconChevronRight size={12} />
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  )
}
