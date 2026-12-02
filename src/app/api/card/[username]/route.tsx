import { ImageResponse } from "next/og"

import { inlineAvatar } from "@/lib/card/avatar"
import { CARD_HEIGHT, CARD_WIDTH } from "@/lib/card/card"
import { cardFonts } from "@/lib/card/fonts"
import { parseCardOptions, stickerSeed } from "@/lib/card/options"
import { PAPER_HEIGHT, PAPER_WIDTH, STORY_HEIGHT, STORY_WIDTH } from "@/lib/card/receipt-card"
import { hasStoryFormat } from "@/lib/card/kinds"
import { parseCardKind, renderCard } from "@/lib/card/set"
import { getContributionYear } from "@/lib/contributions/github"
import { buildPalette } from "@/lib/palette"
import { normaliseUsername } from "@/lib/username"

const STATUS = { not_found: 404, rate_limited: 429, not_configured: 503, upstream: 502 } as const

export async function GET(request: Request, ctx: RouteContext<"/api/card/[username]">) {
  const { username } = await ctx.params
  const login = normaliseUsername(decodeURIComponent(username))
  if (!login) return new Response("Invalid GitHub username", { status: 400 })

  const url = new URL(request.url)
  const { accent, theme, period, backdrop, stickers } = parseCardOptions(url.searchParams)
  const result = await getContributionYear(login, period)
  if (!result.ok) return new Response(result.error, { status: STATUS[result.error] })

  // Previews and link unfurls use 1x; the download is 2x for crisp text on retina screens.
  const scale = url.searchParams.get("download") ? 2 : 1
  const kind = parseCardKind(url.searchParams.get("card"))
  const formatParam = url.searchParams.get("format")
  const story = formatParam === "story" && hasStoryFormat(kind)
  const paper = formatParam === "paper" && hasStoryFormat(kind)
  const year = { ...result.year, profile: { ...result.year.profile, avatarUrl: await inlineAvatar(result.year.profile.avatarUrl) } }
  const element = renderCard(kind, year, buildPalette(accent, theme), {
    scale,
    site: url.host,
    format: story ? "story" : paper ? "paper" : "card",
    backdrop,
    stickers: stickerSeed(stickers, login),
  })
  // This year doesn't have enough in it for that card: say so rather than draw an empty one.
  if (!element) return new Response("Not enough activity for this card", { status: 404 })

  const headers: Record<string, string> = {
    "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
  }
  if (scale === 2) headers["Content-Disposition"] = `attachment; filename="receipts-${result.year.profile.login}${kind === "year" ? "" : `-${kind}`}${story ? "-story" : ""}.png"`

  return new ImageResponse(element, {
    width: (story ? STORY_WIDTH : paper ? PAPER_WIDTH : CARD_WIDTH) * scale,
    height: (story ? STORY_HEIGHT : paper ? PAPER_HEIGHT : CARD_HEIGHT) * scale,
    fonts: await cardFonts(),
    headers,
  })
}
