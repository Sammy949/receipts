import type { ReactElement } from "react"

import { Backdrop } from "@/lib/card/backdrop"
import type { BackdropName } from "@/lib/card/backdrop-names"
import { CARD_HEIGHT, CARD_WIDTH, Card } from "@/lib/card/card"
import { Stickers } from "@/lib/card/stickers"
import { LanguageCard, StackCard, TimeOffCard, WeekCard } from "@/lib/card/insight-cards"
import { ReceiptCard, ReceiptPaper, ReceiptStory } from "@/lib/card/receipt-card"
import { languageInsight, stackInsight, timeOffInsight, weekInsight } from "@/lib/contributions/insights"
import { LANGUAGE_YEARS } from "@/lib/contributions/language-years"
import type { ContributionYear } from "@/lib/contributions/types"
import { CARD_KINDS, type CardKind } from "@/lib/card/kinds"
import { luminance, type Palette } from "@/lib/palette"

export { CARD_KINDS, CARD_LABELS, parseCardKind, type CardKind } from "@/lib/card/kinds"

/**
 * The card element for one kind, or null when this person's year doesn't support it.
 * One place decides availability, so the set and the image route never disagree.
 */
export type RenderOptions = {
  scale?: number
  /** Host shown on the receipt footer, e.g. the site's own domain. */
  site: string
  /** "story": the tall 1080x1920 version; "paper": the paper alone, transparent (receipt only). */
  format?: "card" | "story" | "paper"
  /** An ASCII landscape behind the 16:9 card. */
  backdrop?: BackdropName | null
  /** Sticker seed for the 16:9 card; 0 or missing means none. */
  stickers?: number
}

export function renderCard(
  kind: CardKind,
  year: ContributionYear,
  palette: Palette,
  { scale = 1, site, format = "card", backdrop = null, stickers = 0 }: RenderOptions,
): ReactElement | null {
  // Backdrops and stickers are for the 16:9 card only; the Stories and paper formats stay plain.
  const layered = format === "card" && (backdrop || stickers)
  const card = cardElement(kind, year, backdrop && format === "card" ? { ...palette, canvas: "transparent" } : palette, { scale, site, format })
  if (!card || !layered) return card
  const u = (n: number) => n * scale
  return (
    <div style={{ width: u(CARD_WIDTH), height: u(CARD_HEIGHT), display: "flex", position: "relative", background: palette.bg }}>
      {backdrop ? (
        <Backdrop name={backdrop} width={CARD_WIDTH} height={CARD_HEIGHT} color={palette.accent} opacity={luminance(palette.bg) < 0.5 ? 0.3 : 0.24} u={u} />
      ) : null}
      <div style={{ position: "absolute", left: 0, top: 0, display: "flex" }}>{card}</div>
      {stickers ? <Stickers kind={kind} year={year} seed={stickers} palette={palette} u={u} /> : null}
    </div>
  )
}

function cardElement(
  kind: CardKind,
  year: ContributionYear,
  palette: Palette,
  { scale = 1, site, format = "card" }: RenderOptions,
): ReactElement | null {
  switch (kind) {
    case "year":
      return <Card year={year} palette={palette} scale={scale} />
    case "language": {
      const insight = languageInsight(year)
      return insight ? <LanguageCard year={year} palette={palette} scale={scale} insight={insight} /> : null
    }
    case "stack": {
      const insight = stackInsight(year, LANGUAGE_YEARS)
      return insight ? <StackCard year={year} palette={palette} scale={scale} insight={insight} /> : null
    }
    case "week": {
      const insight = weekInsight(year.weeks)
      return insight ? <WeekCard year={year} palette={palette} scale={scale} insight={insight} /> : null
    }
    case "timeoff": {
      const insight = timeOffInsight(year.weeks)
      return insight ? <TimeOffCard year={year} palette={palette} scale={scale} insight={insight} /> : null
    }
    case "receipt":
      return format === "story" ? (
        <ReceiptStory year={year} palette={palette} scale={scale} site={site} />
      ) : format === "paper" ? (
        <ReceiptPaper year={year} palette={palette} scale={scale} site={site} />
      ) : (
        <ReceiptCard year={year} palette={palette} scale={scale} site={site} />
      )
  }
}

export function availableCards(year: ContributionYear): CardKind[] {
  return CARD_KINDS.filter((kind) => {
    if (kind === "language") return languageInsight(year) !== null
    if (kind === "stack") return stackInsight(year, LANGUAGE_YEARS) !== null
    if (kind === "week") return weekInsight(year.weeks) !== null
    if (kind === "timeoff") return timeOffInsight(year.weeks) !== null
    return true
  })
}
