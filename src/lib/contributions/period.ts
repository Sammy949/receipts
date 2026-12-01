/**
 * Which stretch of time a card covers: a calendar year ("2026") or the rolling last
 * twelve months ("12m", GitHub's own profile view). Client-safe, no server imports.
 */
export type Period = string

export const ROLLING = "12m"
/** GitHub launched in 2008; nothing earlier can have contributions. */
const FIRST_YEAR = 2008

export const isYear = (period: Period) => period !== ROLLING

/**
 * December is recap season for the current year and January for the one just ended.
 * The rest of the year, the rolling view matches what people see on their profile.
 */
export function defaultPeriod(today: Date = new Date()): Period {
  const year = today.getUTCFullYear()
  const month = today.getUTCMonth()
  if (month === 11) return String(year)
  if (month === 0) return String(year - 1)
  return ROLLING
}

export function parsePeriod(value: string | null | undefined, today: Date = new Date()): Period {
  if (value === ROLLING) return ROLLING
  if (value && /^\d{4}$/.test(value)) {
    const year = Number(value)
    if (year >= FIRST_YEAR && year <= today.getUTCFullYear()) return value
  }
  return defaultPeriod(today)
}

/** GraphQL `from`/`to` for a calendar year; undefined means GitHub's rolling default. */
export function periodRange(period: Period): { from: string; to: string } | undefined {
  if (!isYear(period)) return undefined
  return { from: `${period}-01-01T00:00:00Z`, to: `${period}-12-31T23:59:59Z` }
}

/** Words that finish "contributions on GitHub ...". */
export const periodPhrase = (period: Period) => (isYear(period) ? `in ${period}` : "in the last year")
