import type { ReactElement } from "react"

import { Card } from "@/lib/card/card"
import { LanguageCard, StackCard, TimeOffCard, WeekCard } from "@/lib/card/insight-cards"
import { languageInsight, stackInsight, timeOffInsight, weekInsight } from "@/lib/contributions/insights"
import { LANGUAGE_YEARS } from "@/lib/contributions/language-years"
import type { ContributionYear } from "@/lib/contributions/types"
import { CARD_KINDS, type CardKind } from "@/lib/card/kinds"
import type { Palette } from "@/lib/palette"

export { CARD_KINDS, CARD_LABELS, parseCardKind, type CardKind } from "@/lib/card/kinds"

/**
 * The card element for one kind, or null when this person's year doesn't support it.
 * One place decides availability, so the set and the image route never disagree.
 */
export type RenderOptions = {
  scale?: number
  /** Host the cards credit, e.g. the site's own domain. */
  site: string
}

export function renderCard(
  kind: CardKind,
  year: ContributionYear,
  palette: Palette,
  { scale = 1 }: RenderOptions,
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
