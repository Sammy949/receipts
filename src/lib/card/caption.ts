import { isYear, periodPhrase } from "@/lib/contributions/period"
import { computeStats } from "@/lib/contributions/stats"
import type { ContributionYear } from "@/lib/contributions/types"

/** A plain-language caption to post with the card. Facts only, no hype. */
export function suggestCaption(year: ContributionYear): string {
  const stats = computeStats(year.weeks)
  const total = year.total.toLocaleString("en-US")
  const lines = [
    isYear(year.period) ? `My ${year.period} receipt: ${total} contributions on GitHub.` : `${total} contributions on GitHub ${periodPhrase(year.period)}.`,
    "For anyone outside tech: each square is a day, and a contribution is a piece of work saved or shared on GitHub.",
  ]
  if (stats.longestStreak > 1) lines.push(`My longest run was ${stats.longestStreak} days in a row.`)
  return lines.join("\n\n")
}
