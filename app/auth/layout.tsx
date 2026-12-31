import type { Metadata } from "next"
import "./bandlab-accounts.css"
import "./bandlab-login.css"

export const metadata: Metadata = {
  title: {
    default: "Log in",
    template: "%s · Bunnify",
  },
}

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return children
}
