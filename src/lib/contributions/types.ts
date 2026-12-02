export type ContributionDay = {
  /** ISO date, YYYY-MM-DD (UTC calendar day as reported by GitHub). */
  date: string
  count: number
  /** 0 = Sunday ... 6 = Saturday */
  weekday: number
  /**
   * A day of a calendar year that hasn't happened yet. GitHub returns the whole year
   * with zeros; stats skip these (flattenDays) and grids draw them faded.
   */
  future?: true
}

export type ContributionWeek = {
  days: ContributionDay[]
}

export type Profile = {
  login: string
  name: string | null
  avatarUrl: string | null
}

export type LanguageShare = {
  name: string
  /** Public commits this year in repos whose main language is `name`. */
  commits: number
}

/** What GitHub tells a stranger about the kind of work behind the total. */
export type WorkMix = {
  /** Public commits in the window (the only work GitHub attributes to a language). */
  publicCommits: number
  /** Private contributions, counted only if the user turned that setting on. No details. */
  privateCount: number
  /** Commit-weighted main language of the top 100 repos, largest first. */
  languages: LanguageShare[]
  pullRequests: number
  reviews: number
  issues: number
}

export type ContributionYear = {
  /** "2026" for a calendar year, "12m" for the rolling last twelve months. */
  period: string
  profile: Profile
  total: number
  /** Years this account has contributions in, newest first (from GitHub). */
  years?: number[]
  weeks: ContributionWeek[]
  work: WorkMix
}

export type LookupError = "not_found" | "rate_limited" | "not_configured" | "upstream"

export type LookupResult =
  | { ok: true; year: ContributionYear; source: "github" | "fixture" }
  | { ok: false; error: LookupError }
