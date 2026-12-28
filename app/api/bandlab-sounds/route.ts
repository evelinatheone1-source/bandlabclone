import { NextResponse, type NextRequest } from "next/server"

// BandLab's CDN does not send CORS headers, so the studio streams sounds through
// this same-origin proxy before decoding them into Web Audio buffers.
const ALLOWED_HOST = "static.bandlab.com"
const ALLOWED_PATH = /^\/(?:loops-formatted|loops-original)\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(?:wav|m4a|mp3)$/i

export async function GET(request: NextRequest) {
  const raw = request.nextUrl.searchParams.get("url")
  if (!raw) return NextResponse.json({ error: "Missing url" }, { status: 400 })

  let target: URL
  try {
    target = new URL(raw)
  } catch {
    return NextResponse.json({ error: "Invalid url" }, { status: 400 })
  }

  if (target.protocol !== "https:" || target.hostname !== ALLOWED_HOST || !ALLOWED_PATH.test(target.pathname)) {
    return NextResponse.json({ error: "URL not allowed" }, { status: 400 })
  }

  let upstream: Response
  try {
    upstream = await fetch(target, { signal: AbortSignal.timeout(20000) })
  } catch {
    return NextResponse.json({ error: "Could not reach BandLab" }, { status: 502 })
  }

  if (!upstream.ok || !upstream.body) {
    return NextResponse.json({ error: "BandLab did not return the sound" }, { status: 502 })
  }

  const contentType = upstream.headers.get("content-type") ?? ""
  if (!/^(audio\/|application\/octet-stream)/i.test(contentType)) {
    return NextResponse.json({ error: "Unexpected audio type" }, { status: 502 })
  }

  return new NextResponse(upstream.body, {
    headers: {
      "Content-Type": contentType.startsWith("audio/") ? contentType : "audio/wav",
      "Cache-Control": "public, max-age=86400, immutable",
    },
  })
}
