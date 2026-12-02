/**
 * Backdrop names and labels, safe to import from client components: the scene code
 * itself lives in backdrop.tsx and only runs on the server.
 */
export const BACKDROP_LABELS = {
  earthrise: "Earthrise",
  "alpine-dawn": "Alpine",
  "kyoto-dusk": "Kyoto",
  "ocean-sunset": "Ocean",
  "tokyo-rain": "Tokyo",
} as const

export type BackdropName = keyof typeof BACKDROP_LABELS

export const BACKDROP_NAMES = Object.keys(BACKDROP_LABELS) as BackdropName[]

export const parseBackdrop = (value: string | null): BackdropName | null =>
  value && value in BACKDROP_LABELS ? (value as BackdropName) : null
