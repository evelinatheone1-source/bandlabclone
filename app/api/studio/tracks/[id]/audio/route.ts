import { get } from "@vercel/blob"
import { NextResponse, type NextRequest } from "next/server"
import { getStudioTrack } from "@/lib/studio-store"

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params
    if (!UUID_PATTERN.test(id)) return new NextResponse("Not found", { status: 404 })

    const track = await getStudioTrack(id)
    if (!track) return new NextResponse("Not found", { status: 404 })

    const result = await get(track.audioPathname, {
      access: "private",
      ifNoneMatch: request.headers.get("if-none-match") ?? undefined,
    })
    if (!result) return new NextResponse("Not found", { status: 404 })

    if (result.statusCode === 304) {
      return new NextResponse(null, {
        status: 304,
        headers: {
          ETag: result.blob.etag,
          "Cache-Control": "public, max-age=3600",
        },
      })
    }

    return new NextResponse(result.stream, {
      headers: {
        "Content-Type": result.blob.contentType,
        "Content-Length": String(result.blob.size),
        "X-Content-Type-Options": "nosniff",
        ETag: result.blob.etag,
        "Cache-Control": "public, max-age=3600",
      },
    })
  } catch (error) {
    console.log("[v0] published track audio delivery failed:", error instanceof Error ? error.message : error)
    return NextResponse.json({ error: "Could not load track audio." }, { status: 500 })
  }
}
