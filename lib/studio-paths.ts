export type StudioBlobFolder = "assets" | "tracks"

export function isOwnStudioPathname(
  ownerId: string,
  pathname: unknown,
  folder: StudioBlobFolder,
): pathname is string {
  if (typeof pathname !== "string") return false
  const prefix = `studio/${ownerId}/${folder}/`
  if (!pathname.startsWith(prefix)) return false
  const filename = pathname.slice(prefix.length)
  return filename.length > 0 && filename.length <= 220 && /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(filename)
}
