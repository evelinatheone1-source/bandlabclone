import { handleUpload, type HandleUploadBody } from "@vercel/blob/client"
import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { isOwnStudioPathname, type StudioBlobFolder } from "@/lib/studio-paths"

const MAX_UPLOAD_BYTES = 100 * 1024 * 1024
const ALLOWED_CONTENT_TYPES = [
  "audio/*",
  "video/mp4",
  "application/octet-stream",
]

function folderFor(ownerId: string, pathname: string): StudioBlobFolder | null {
  if (!pathname.startsWith(`studio/${ownerId}/`)) return null
  if (isOwnStudioPathname(ownerId, pathname, "assets")) return "assets"
  if (isOwnStudioPathname(ownerId, pathname, "tracks")) return "tracks"
  return null
}

export async function POST(request: Request) {
  let body: HandleUploadBody
  try {
    body = (await request.json()) as HandleUploadBody
  } catch {
    return NextResponse.json({ error: "Invalid upload request." }, { status: 400 })
  }

  try {
    const response = await handleUpload({
      request,
      body,
      onBeforeGenerateToken: async (pathname) => {
        const supabase = await createClient()
        const {
          data: { user },
        } = await supabase.auth.getUser()
        if (!user) throw new Error("Unauthorized")
        if (!folderFor(user.id, pathname)) throw new Error("Invalid upload path")
        return {
          allowedContentTypes: ALLOWED_CONTENT_TYPES,
          maximumSizeInBytes: MAX_UPLOAD_BYTES,
          addRandomSuffix: true,
          tokenPayload: JSON.stringify({ ownerId: user.id }),
        }
      },
    })
    return NextResponse.json(response)
  } catch (error) {
    const message = error instanceof Error ? error.message : "Upload was rejected."
    if (message !== "Unauthorized" && message !== "Invalid upload path") {
      console.log("[v0] studio upload token failed:", message)
    }
    return NextResponse.json({ error: message }, { status: message === "Unauthorized" ? 401 : 400 })
  }
}
