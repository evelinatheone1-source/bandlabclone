import Link from "next/link"
import { IconCrown } from "./icons"

export function MembershipBanner({ className }: { className?: string }) {
  return (
    <section className={`relative overflow-hidden rounded-3xl bg-night p-5 text-onnight ${className ?? ""}`}>
      <div className="flex items-center gap-2 text-amber">
        <IconCrown size={18} />
        <span className="text-[12px] font-semibold uppercase tracking-[0.14em]">Membership</span>
      </div>
      <h2 className="mt-3 text-balance text-[18px] font-semibold leading-6">
        Propel your creator journey with Membership
      </h2>
      <p className="mt-2 text-[13px] leading-5 text-onnight-2">
        Unlock exclusive creation tools, earn from your music with artist services, and steal the spotlight with
        platform perks.
      </p>
      <Link
        href="/services"
        className="mt-4 inline-flex h-10 items-center justify-center rounded-full bg-brand px-5 text-[14px] font-semibold text-onbrand transition-opacity hover:opacity-90"
      >
        Get Membership
      </Link>
    </section>
  )
}
