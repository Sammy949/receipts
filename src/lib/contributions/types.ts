export type ContributionDay = {
  /** ISO date, YYYY-MM-DD (UTC calendar day as reported by GitHub). */
  date: string
  count: number
  /** 0 = Sunday ... 6 = Saturday */
  weekday: number
}

export type ContributionWeek = {
  days: ContributionDay[]
}

export type Profile = {
  login: string
  name: string | null
  avatarUrl: string | null
}

export type ContributionYear = {
  profile: Profile
  total: number
  weeks: ContributionWeek[]
}

export type LookupError = "not_found" | "rate_limited" | "not_configured" | "upstream"

export type LookupResult =
  | { ok: true; year: ContributionYear; source: "github" | "fixture" }
  | { ok: false; error: LookupError }
