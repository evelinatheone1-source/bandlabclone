import type { NextRequest } from "next/server"
import { NextResponse } from "next/server"
import { updateSession } from "@/lib/supabase/proxy"

export async function proxy(request: NextRequest) {
  // Design previews are public and must load without a Supabase session so the
  // phone layout can be reviewed on any device (including iPad, which the auth
  // gate would otherwise bounce to the login screen).
  if (request.nextUrl.pathname.startsWith("/preview")) {
    return NextResponse.next()
  }
  return await updateSession(request)
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|wasm/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2)$).*)",
  ],
}
