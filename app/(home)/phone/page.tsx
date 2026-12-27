import type { Metadata, Viewport } from "next"
import { BandlabHomePhone } from "../bandlab-home-phone"

export const metadata: Metadata = {
  title: "Home",
  description: "Discover Hot Now on BandLab - Make Music Online.",
}

export const viewport: Viewport = {
  viewportFit: "cover",
}

// Viewing the phone layout on a desktop: /phone always renders the iPhone Home.
export default function PhoneHomePage() {
  return <BandlabHomePhone />
}
