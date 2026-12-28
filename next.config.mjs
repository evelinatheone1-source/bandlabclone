/** @type {import('next').NextConfig} */
const phonePages = [
  "./components/bandlab/pages/feed.html",
  "./components/bandlab/pages/library.html",
  "./components/bandlab/pages/profile.html",
  "./components/bandlab/pages/notifications.html",
]

const nextConfig = {
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  outputFileTracingIncludes: {
    "/": ["./app/(home)/bandlab-home.html"],
    "/feed": phonePages,
    "/library": phonePages,
    "/profile": phonePages,
    "/notifications": phonePages,
    "/settings": phonePages,
    "/u/[username]": phonePages,
  },
  async redirects() {
    return [
      // The captured phone Home links Create to /mastering; Studio is this app's create flow.
      { source: "/mastering", destination: "/studio", permanent: false },
      { source: "/create", destination: "/studio", permanent: false },
    ]
  },
}

export default nextConfig
