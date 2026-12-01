import type { ReactElement } from "react"

import { Card } from "@/lib/card/card"
import { ComebackCard, LanguageCard, WeekCard } from "@/lib/card/insight-cards"
import { comebackInsight, languageInsight, weekInsight } from "@/lib/contributions/insights"
import type { ContributionYear } from "@/lib/contributions/types"
import { CARD_KINDS, type CardKind } from "@/lib/card/kinds"
import type { Palette } from "@/lib/palette"

export { CARD_KINDS, CARD_LABELS, parseCardKind, type CardKind } from "@/lib/card/kinds"

/**
 * The card element for one kind, or null when this person's year doesn't support it.
 * One place decides availability, so the set and the image route never disagree.
 */
export function renderCard(kind: CardKind, year: ContributionYear, palette: Palette, scale = 1): ReactElement | null {
  switch (kind) {
    case "year":
      return <Card year={year} palette={palette} scale={scale} />
    case "language": {
      const insight = languageInsight(year)
      return insight ? <LanguageCard year={year} palette={palette} scale={scale} insight={insight} /> : null
    }
    case "week": {
      const insight = weekInsight(year.weeks)
      return insight ? <WeekCard year={year} palette={palette} scale={scale} insight={insight} /> : null
    }
    case "comeback": {
      const insight = comebackInsight(year.weeks)
      return insight ? <ComebackCard year={year} palette={palette} scale={scale} insight={insight} /> : null
    }
  }
}

export function availableCards(year: ContributionYear): CardKind[] {
  return CARD_KINDS.filter((kind) => {
    if (kind === "year") return true
    if (kind === "language") return languageInsight(year) !== null
    if (kind === "week") return weekInsight(year.weeks) !== null
    return comebackInsight(year.weeks) !== null
  })
}
