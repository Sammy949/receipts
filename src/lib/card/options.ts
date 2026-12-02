import { parseBackdrop, type BackdropName } from "@/lib/card/backdrop-names"
import { defaultPeriod, parsePeriod, type Period } from "@/lib/contributions/period"
import { DEFAULT_ACCENT, parseHex, type Theme } from "@/lib/palette"

export type CardOptions = {
  accent: string
  theme: Theme
  /** "2026" or "12m". Left out of URLs when it matches the season's default. */
  period: Period
  /** An ASCII landscape behind the card; Earthrise by default so people see there are backdrops. Null is "none". */
  backdrop: BackdropName | null
  /** Seed for the stickers; 0 means no stickers (the default). */
  stickers: number
}

type ParamSource = { get(name: string): string | null }

export function parseCardOptions(params: ParamSource): CardOptions {
  return {
    accent: parseHex(params.get("accent")) ?? DEFAULT_ACCENT,
    theme: params.get("theme") === "light" ? "light" : "dark",
    period: parsePeriod(params.get("period")),
    backdrop: params.get("backdrop") === "none" ? null : (parseBackdrop(params.get("backdrop")) ?? DEFAULT_BACKDROP),
    stickers: parseSeed(params.get("stickers")),
  }
}

/** Query string for a card, leaving out defaults so shared URLs stay short. */
export const DEFAULT_BACKDROP: BackdropName = "earthrise"

const parseSeed = (value: string | null) => {
  const n = Number(value)
  return Number.isInteger(n) && n > 0 && n < 100000 ? n : 0
}

export function cardQuery({ accent, theme, period, backdrop, stickers }: CardOptions): string {
  const params = new URLSearchParams()
  if (period !== defaultPeriod()) params.set("period", period)
  if (accent !== DEFAULT_ACCENT) params.set("accent", accent.slice(1))
  if (theme !== "dark") params.set("theme", theme)
  if (backdrop !== DEFAULT_BACKDROP) params.set("backdrop", backdrop ?? "none")
  if (stickers) params.set("stickers", String(stickers))
  const query = params.toString()
  return query ? `?${query}` : ""
}
