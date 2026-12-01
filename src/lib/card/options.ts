import { defaultPeriod, parsePeriod, type Period } from "@/lib/contributions/period"
import { DEFAULT_ACCENT, parseHex, type Theme } from "@/lib/palette"

export type CardOptions = {
  accent: string
  theme: Theme
  /** "2026" or "12m". Left out of URLs when it matches the season's default. */
  period: Period
}

type ParamSource = { get(name: string): string | null }

export function parseCardOptions(params: ParamSource): CardOptions {
  return {
    accent: parseHex(params.get("accent")) ?? DEFAULT_ACCENT,
    theme: params.get("theme") === "light" ? "light" : "dark",
    period: parsePeriod(params.get("period")),
  }
}

/** Query string for a card, leaving out defaults so shared URLs stay short. */
export function cardQuery({ accent, theme, period }: CardOptions): string {
  const params = new URLSearchParams()
  if (period !== defaultPeriod()) params.set("period", period)
  if (accent !== DEFAULT_ACCENT) params.set("accent", accent.slice(1))
  if (theme !== "dark") params.set("theme", theme)
  const query = params.toString()
  return query ? `?${query}` : ""
}
