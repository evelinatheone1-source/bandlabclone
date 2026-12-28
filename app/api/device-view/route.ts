import { NextResponse, type NextRequest } from "next/server"
import { DEVICE_VIEW_COOKIE, DEVICE_VIEW_MAX_AGE, parseDevicePreference } from "@/lib/view-preference"

function safeNextPath(value: string | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || /[\r\n]/.test(value)) return "/"
  return value
}

// GET /api/device-view?view=iphone|desktop&next=/path — saves the preview switch and returns there.
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  const view = params.get("view")
  const preference = parseDevicePreference(view)

  const response = new NextResponse(null, {
    status: 307,
    headers: {
      location: safeNextPath(params.get("next")),
      "cache-control": "no-store",
    },
  })

  if (preference === "iphone" || preference === "desktop") {
    response.cookies.set(DEVICE_VIEW_COOKIE, preference, {
      path: "/",
      maxAge: DEVICE_VIEW_MAX_AGE,
      sameSite: "none",
      secure: true,
    })
  } else {
    response.cookies.delete(DEVICE_VIEW_COOKIE)
  }

  return response
}
