import "server-only"

import { cacheLife } from "next/cache"

/**
 * The avatar as a data URL, fetched here rather than by the renderer, so a slow or
 * failed download leaves the avatar out cleanly instead of drawing an empty frame
 * (the Stories receipt's photo sticker would otherwise show as a blank white tile).
 * Cached for days: avatar URLs change when the picture does.
 */
export async function inlineAvatar(url: string | null): Promise<string | null> {
  "use cache"
  if (!url) return null
  const data = await download(url)
  // Keep a picture for days; forget a failure in seconds, so the next view tries again.
  if (data) cacheLife("days")
  else cacheLife("seconds")
  return data
}

async function download(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(4000) })
    if (!response.ok) return null
    const type = response.headers.get("content-type") ?? "image/png"
    const bytes = Buffer.from(await response.arrayBuffer())
    return `data:${type};base64,${bytes.toString("base64")}`
  } catch {
    return null
  }
}
