import type { Metadata } from "next"
import { SoufleeWordmark } from "@/components/brand/souflee-wordmark"

export const metadata: Metadata = {
  title: {
    default: "Sign in",
    template: "%s · SoufLee & BandLab",
  },
}

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="app-theme flex min-h-dvh flex-col items-center justify-center bg-ink px-4 py-10 text-fg">
      <div className="w-full max-w-[420px]">
        <div className="mb-6 flex justify-center">
          <SoufleeWordmark size="lg" />
        </div>
        {children}
      </div>
      <p className="mt-8 text-center text-[12px] text-fg-3">Create, listen and share music with the community.</p>
    </div>
  )
}
