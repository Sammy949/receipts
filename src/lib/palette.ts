export type Theme = "dark" | "light"

export const DEFAULT_ACCENT = "#e0623a"

export const ACCENT_PRESETS = [
  { name: "Orange", hex: "#e0623a" },
  { name: "Green", hex: "#3fb950" },
  { name: "Blue", hex: "#4493f8" },
  { name: "Pink", hex: "#e8618c" },
  { name: "Gold", hex: "#d4a72c" },
] as const

const NEUTRALS = {
  dark: { bg: "#100f0c", fg: "#eceae0", muted: "#9a978a", empty: "#1d1b16" },
  light: { bg: "#fbfbf9", fg: "#16150f", muted: "#6f6d63", empty: "#eeede6" },
} as const

const HEX = /^#?([0-9a-f]{6})$/i

/** Returns a normalised lowercase #rrggbb, or null if the input isn't a 6-digit hex colour. */
export function parseHex(input: string | null | undefined): string | null {
  const match = input?.trim().match(HEX)
  return match ? `#${match[1].toLowerCase()}` : null
}

function toRgb(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function toHex([r, g, b]: [number, number, number]): string {
  return `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`
}

/** Linear mix in sRGB: amount 0 returns `from`, 1 returns `to`. */
export function mix(from: string, to: string, amount: number): string {
  const a = toRgb(from)
  const b = toRgb(to)
  return toHex([0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * amount) as [number, number, number])
}

export type Palette = {
  bg: string
  fg: string
  muted: string
  /** Five cell colours, level 0 (no activity) to level 4. */
  levels: [string, string, string, string, string]
}

/**
 * Builds a five-step ramp from one accent. Low levels sit close to the background,
 * the top level pushes past the accent (lighter on dark, deeper on light) so the
 * busiest days always read as the strongest.
 */
export function buildPalette(accent: string, theme: Theme): Palette {
  const n = NEUTRALS[theme]
  const peak = theme === "dark" ? mix(accent, "#ffffff", 0.12) : mix(accent, "#000000", 0.28)
  return {
    bg: n.bg,
    fg: n.fg,
    muted: n.muted,
    levels: [n.empty, mix(n.bg, accent, 0.3), mix(n.bg, accent, 0.55), mix(n.bg, accent, 0.82), peak],
  }
}
