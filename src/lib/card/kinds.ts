/** Card names, safe to import from client components (no renderer code). */
/** Story order: the receipt is the finale, so autoplay ends there. */
export const CARD_KINDS = ["year", "language", "stack", "week", "timeoff", "receipt"] as const
export type CardKind = (typeof CARD_KINDS)[number]

export const CARD_LABELS: Record<CardKind, string> = {
  year: "Year",
  language: "Top language",
  stack: "Stack birth year",
  week: "Week",
  timeoff: "Time off",
  receipt: "Receipt",
}

export function parseCardKind(value: string | null): CardKind {
  return CARD_KINDS.find((kind) => kind === value) ?? "year"
}

/** Every card has a 9:16 version for Stories; only the receipt also has the paper alone. */
export const hasStoryFormat = (kind: CardKind) => CARD_KINDS.includes(kind)

/** Appends `card=` to a card query string, leaving it out for the main card. */
export function withCard(query: string, kind: CardKind): string {
  if (kind === "year") return query
  return `${query}${query ? "&" : "?"}card=${kind}`
}
