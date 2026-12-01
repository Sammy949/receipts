/** Card names, safe to import from client components (no renderer code). */
/** Story order: the receipt is the finale, so autoplay ends there. */
export const CARD_KINDS = ["year", "language", "stack", "week", "timeoff", "receipt"] as const
export type CardKind = (typeof CARD_KINDS)[number]

export const CARD_LABELS: Record<CardKind, string> = {
  year: "Your year",
  language: "Top language",
  stack: "Stack birth year",
  week: "Your week",
  timeoff: "Time off",
  receipt: "Your receipt",
}

export function parseCardKind(value: string | null): CardKind {
  return CARD_KINDS.find((kind) => kind === value) ?? "year"
}

/** Only the receipt has a tall version, for Stories. */
export const hasStoryFormat = (kind: CardKind) => kind === "receipt"

/** Appends `card=` to a card query string, leaving it out for the main card. */
export function withCard(query: string, kind: CardKind): string {
  if (kind === "year") return query
  return `${query}${query ? "&" : "?"}card=${kind}`
}
