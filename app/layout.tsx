import { Analytics } from "@vercel/analytics/next"
import type { Metadata, Viewport } from "next"
import { Inter } from "next/font/google"
import { DeviceViewSwitch } from "@/components/preview/device-view-switch"
import { DeviceViewSync } from "@/components/preview/device-view-sync"
import { getDeviceContext } from "@/lib/device"
import "./globals.css"

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
})

export const metadata: Metadata = {
  title: {
    default: "BandLab",
    template: "%s · BandLab",
  },
  description:
    "The cloud platform where musicians and fans create music, collaborate and engage with each other across the globe.",
  applicationName: "BandLab",
  generator: "v0.app",
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  colorScheme: "light",
  themeColor: "#010101",
  viewportFit: "cover",
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const device = await getDeviceContext()

  return (
    <html lang="en" className={`${inter.variable} bg-ink`}>
      <body className="bg-ink font-sans antialiased">
        {children}
        <DeviceViewSync preference={device.preference} realPhone={device.realPhone} />
        <DeviceViewSwitch phone={device.phone} realPhone={device.realPhone} />
        {process.env.NODE_ENV === "production" && <Analytics />}
      </body>
    </html>
  )
}
