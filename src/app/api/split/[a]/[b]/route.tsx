import { ImageResponse } from "next/og"

import { Backdrop } from "@/lib/card/backdrop"
import { CARD_HEIGHT, CARD_WIDTH } from "@/lib/card/card"
import { cardFonts } from "@/lib/card/fonts"
import { parseCardOptions } from "@/lib/card/options"
import { SplitCard } from "@/lib/card/receipt-card"
import { getContributionYear } from "@/lib/contributions/github"
import { buildPalette, luminance } from "@/lib/palette"
import { normaliseUsername } from "@/lib/username"

const STATUS = { not_found: 404, rate_limited: 429, not_configured: 503, upstream: 502 } as const

/** Two people's years on one receipt, as a 1600x900 PNG. Same options as the card route. */
export async function GET(request: Request, ctx: RouteContext<"/api/split/[a]/[b]">) {
  const params = await ctx.params
  const a = normaliseUsername(decodeURIComponent(params.a))
  const b = normaliseUsername(decodeURIComponent(params.b))
  if (!a || !b) return new Response("Invalid GitHub username", { status: 400 })

  const url = new URL(request.url)
  const { accent, theme, period, backdrop } = parseCardOptions(url.searchParams)
  const [left, right] = await Promise.all([getContributionYear(a, period), getContributionYear(b, period)])
  if (!left.ok) return new Response(`${a}: ${left.error}`, { status: STATUS[left.error] })
  if (!right.ok) return new Response(`${b}: ${right.error}`, { status: STATUS[right.error] })

  const scale = url.searchParams.get("download") ? 2 : 1
  const u = (n: number) => n * scale
  const palette = buildPalette(accent, theme)
  const card = (
    <SplitCard a={left.year} b={right.year} palette={backdrop ? { ...palette, canvas: "transparent" } : palette} scale={scale} site={url.host} />
  )
  const element = backdrop ? (
    <div style={{ width: u(CARD_WIDTH), height: u(CARD_HEIGHT), display: "flex", position: "relative", background: palette.bg }}>
      <Backdrop name={backdrop} width={CARD_WIDTH} height={CARD_HEIGHT} color={palette.accent} opacity={luminance(palette.bg) < 0.5 ? 0.3 : 0.24} u={u} />
      <div style={{ position: "absolute", left: 0, top: 0, display: "flex" }}>{card}</div>
    </div>
  ) : (
    card
  )

  const headers: Record<string, string> = { "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400" }
  if (scale === 2) headers["Content-Disposition"] = `attachment; filename="receipts-${left.year.profile.login}-vs-${right.year.profile.login}.png"`
  return new ImageResponse(element, { width: u(CARD_WIDTH), height: u(CARD_HEIGHT), fonts: await cardFonts(), headers })
}
