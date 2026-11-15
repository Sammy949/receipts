import { ImageResponse } from "next/og"

import { CARD_HEIGHT, CARD_WIDTH, Card } from "@/lib/card/card"
import { cardFonts } from "@/lib/card/fonts"
import { parseCardOptions } from "@/lib/card/options"
import { getContributionYear } from "@/lib/contributions/github"
import { buildPalette } from "@/lib/palette"
import { normaliseUsername } from "@/lib/username"

const STATUS = { not_found: 404, rate_limited: 429, not_configured: 503, upstream: 502 } as const

export async function GET(request: Request, ctx: RouteContext<"/api/card/[username]">) {
  const { username } = await ctx.params
  const login = normaliseUsername(decodeURIComponent(username))
  if (!login) return new Response("Invalid GitHub username", { status: 400 })

  const result = await getContributionYear(login)
  if (!result.ok) return new Response(result.error, { status: STATUS[result.error] })

  const url = new URL(request.url)
  const { accent, theme } = parseCardOptions(url.searchParams)
  // Previews and link unfurls use 1x; the download is 2x for crisp text on retina screens.
  const scale = url.searchParams.get("download") ? 2 : 1

  const headers: Record<string, string> = {
    "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
  }
  if (scale === 2) headers["Content-Disposition"] = `attachment; filename="receipts-${result.year.profile.login}.png"`

  return new ImageResponse(<Card year={result.year} palette={buildPalette(accent, theme)} scale={scale} />, {
    width: CARD_WIDTH * scale,
    height: CARD_HEIGHT * scale,
    fonts: await cardFonts(),
    headers,
  })
}
