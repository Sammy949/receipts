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
  /**
   * Sticker arrangement. Null (the default) means this person's own arrangement, seeded
   * from their username; 0 turns stickers off; any other number is a shuffle.
   */
  stickers: number | null
}

type ParamSource = { get(name: string): string | null }

export function parseCardOptions(params: ParamSource): CardOptions {
  return {
    accent: parseHex(params.get("accent")) ?? DEFAULT_ACCENT,
    theme: params.get("theme") === "light" ? "light" : "dark",
    period: parsePeriod(params.get("period")),
    backdrop: params.get("backdrop") === "none" ? null : (parseBackdrop(params.get("backdrop")) ?? DEFAULT_BACKDROP),
    stickers: parseStickers(params.get("stickers")),
  }
}

/** Query string for a card, leaving out defaults so shared URLs stay short. */
export const DEFAULT_BACKDROP: BackdropName = "earthrise"

const parseStickers = (value: string | null) => {
  if (value === null) return null
  const n = Number(value)
  return Number.isInteger(n) && n >= 0 && n < 100000 ? n : null
}

/** The sticker seed a card renders with: the person's own by default, 0 for none. */
export function stickerSeed(stickers: number | null, login: string): number {
  if (stickers !== null) return stickers
  let h = 2166136261
  for (const ch of login.toLowerCase()) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return 1 + ((h >>> 0) % 99998)
}

export function cardQuery({ accent, theme, period, backdrop, stickers }: CardOptions): string {
  const params = new URLSearchParams()
  if (period !== defaultPeriod()) params.set("period", period)
  if (accent !== DEFAULT_ACCENT) params.set("accent", accent.slice(1))
  if (theme !== "dark") params.set("theme", theme)
  if (backdrop !== DEFAULT_BACKDROP) params.set("backdrop", backdrop ?? "none")
  if (stickers !== null) params.set("stickers", String(stickers))
  const query = params.toString()
  return query ? `?${query}` : ""
}
