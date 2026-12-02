import { isYear } from "@/lib/contributions/period"
import { languageInsight, timeOffInsight } from "@/lib/contributions/insights"
import { computeStats } from "@/lib/contributions/stats"
import type { ContributionYear } from "@/lib/contributions/types"

const num = (n: number) => n.toLocaleString("en-US")

/**
 * A caption to post with the cards, in the season's voice: everyone's posting their
 * Wrapped, this is a receipt. Then the year itemised in one line, a plain-words note for
 * people outside tech, and the link. Facts only: a line is left out when its number is.
 */
export function suggestCaption(year: ContributionYear, link: string): string {
  const stats = computeStats(year.weeks)
  const language = languageInsight(year)
  const off = timeOffInsight(year.weeks)
  const season = isYear(year.period) ? year.period : "last 12 months"

  const items = [
    `${num(year.total)} contributions`,
    `${num(stats.activeDays)} days showed up`,
    stats.longestStreak > 1 ? `${num(stats.longestStreak)}-day longest run` : null,
    off ? `${num(off.daysOff)} days off GitHub` : null,
    language ? `mostly ${language.top.name}` : null,
  ].filter(Boolean)

  return [
    `Everyone's posting their Wrapped. Here's my ${season} receipt.`,
    items.join(" · "),
    "For anyone outside tech: a contribution is a piece of work saved or shared on GitHub.",
    `Itemised at ${link}`,
  ].join("\n\n")
}
