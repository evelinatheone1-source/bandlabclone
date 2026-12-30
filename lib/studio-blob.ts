import { upload } from "@vercel/blob/client"
import type { StudioBlobFolder } from "./studio-paths"

const EXTENSION_BY_TYPE: Record<string, string> = {
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/wave": "wav",
  "audio/mpeg": "mp3",
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/aac": "aac",
  "audio/ogg": "ogg",
  "audio/webm": "webm",
  "audio/flac": "flac",
  "audio/x-flac": "flac",
}

export function normalizeAudioContentType(type: string): string {
  const base = (type || "audio/webm").split(";")[0].trim().toLowerCase()
  return base.startsWith("audio/") || base === "video/mp4" ? base : "audio/webm"
}

function safeFileName(name: string, contentType: string): string {
  const extension = EXTENSION_BY_TYPE[contentType] ?? "webm"
  const base = name
    .replace(/\.[^.]+$/, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "_")
    .replace(/^[._-]+/, "")
    .slice(0, 80)
  return `${base || "clip"}.${extension}`
}

export async function uploadStudioBlob(input: {
  ownerId: string
  folder: StudioBlobFolder
  data: Blob | File
  filename: string
  contentType?: string
}) {
  const contentType = normalizeAudioContentType(input.contentType ?? input.data.type)
  const filename = safeFileName(input.filename, contentType)
  const pathname = `studio/${input.ownerId}/${input.folder}/${crypto.randomUUID()}-${filename}`
  return upload(pathname, input.data, {
    access: "private",
    handleUploadUrl: "/api/studio/upload",
    contentType,
    multipart: input.data.size > 8 * 1024 * 1024,
  })
}
