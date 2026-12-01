import { flattenDays } from "./stats"
import type { ContributionWeek, ContributionYear, LanguageShare } from "./types"

/**
 * Extra cards. Each insight returns null when the data is too thin to say something
 * true and interesting, so a quiet year gets fewer cards instead of empty ones.
 */

/** GitHub labels some repos with these, but they aren't what a person "built in". */
const NOT_A_LANGUAGE = new Set(["Markdown", "MDX", "Text", "Roff", "reStructuredText"])

export function languageShares(entries: { name: string | null; commits: number }[]): LanguageShare[] {
  const totals = new Map<string, number>()
  for (const { name, commits } of entries) {
    if (!name || NOT_A_LANGUAGE.has(name) || commits <= 0) continue
    totals.set(name, (totals.get(name) ?? 0) + commits)
  }
  return [...totals].map(([name, commits]) => ({ name, commits })).sort((a, b) => b.commits - a.commits)
}

export const LANGUAGE_MIN_COMMITS = 10

export type LanguageInsight = {
  top: LanguageShare
  /** Top three plus "Other", shares summing to 1. */
  slices: { name: string; share: number }[]
  /** Commits that have a language: the base every share is a fraction of. */
  counted: number
  privateCount: number
  /** Private work outweighs the public commits this card is built from. */
  mostlyPrivate: boolean
}

export function languageInsight(year: ContributionYear): LanguageInsight | null {
  const { languages, privateCount, publicCommits } = year.work
  const counted = languages.reduce((sum, l) => sum + l.commits, 0)
  if (counted < LANGUAGE_MIN_COMMITS) return null

  const slices = languages.slice(0, 3).map((l) => ({ name: l.name, share: l.commits / counted }))
  const rest = 1 - slices.reduce((sum, s) => sum + s.share, 0)
  if (rest > 0.005) slices.push({ name: "Other", share: rest })

  return { top: languages[0], slices, counted, privateCount, mostlyPrivate: privateCount > publicCommits }
}

export const WEEK_MIN_ACTIVE_DAYS = 30

export type WeekInsight = {
  /** Contributions per weekday, 0 = Sunday. */
  totals: number[]
  top: number
  topShare: number
  weekendShare: number
}

export function weekInsight(weeks: ContributionWeek[]): WeekInsight | null {
  const days = flattenDays(weeks)
  if (days.filter((d) => d.count > 0).length < WEEK_MIN_ACTIVE_DAYS) return null

  const totals = [0, 0, 0, 0, 0, 0, 0]
  for (const day of days) totals[day.weekday] += day.count
  const sum = totals.reduce((a, b) => a + b, 0)
  const top = totals.indexOf(Math.max(...totals))
  return { totals, top, topShare: totals[top] / sum, weekendShare: (totals[0] + totals[6]) / sum }
}

/*
 * Thresholds tested on 35 random accounts (2026-12-01): a strict "5 days in a row
 * after the break" rule fired for 2 of them; also accepting "back on 8 of the next
 * 30 days" fires for 15, and still describes a real return.
 */
export const BREAK_MIN_DAYS = 14
export const COMEBACK_STREAK_DAYS = 5
export const COMEBACK_WINDOW = 30
export const COMEBACK_MIN_ACTIVE = 8

export type ComebackInsight = {
  /** Indexes into the flattened day list. */
  breakStart: number
  breakDays: number
  /** Days in a row straight after the break. */
  streakDays: number
  /** Active days in the window after the break (window is cut short by the end of the data). */
  activeAfter: number
  windowDays: number
  /** Which way to tell it: an unbroken run, or a steady return. */
  shape: "streak" | "return"
  dates: { breakStart: string; breakEnd: string; until: string }
}

/**
 * The longest rest that sits between two active stretches and is followed by a real
 * return. Gaps at the edges of the window are left out: an empty start may just be
 * before someone began, and an empty end is a break that hasn't ended yet.
 */
export function comebackInsight(weeks: ContributionWeek[]): ComebackInsight | null {
  const days = flattenDays(weeks)
  let best: ComebackInsight | null = null
  let seenActive = false
  let i = 0

  while (i < days.length) {
    if (days[i].count > 0) {
      seenActive = true
      i += 1
      continue
    }
    const start = i
    while (i < days.length && days[i].count === 0) i += 1
    const breakDays = i - start
    if (!seenActive || i >= days.length || breakDays < BREAK_MIN_DAYS) continue

    let end = i
    while (end < days.length && days[end].count > 0) end += 1
    const streakDays = end - i
    const window = days.slice(i, i + COMEBACK_WINDOW)
    const activeAfter = window.filter((d) => d.count > 0).length

    const shape = streakDays >= COMEBACK_STREAK_DAYS ? "streak" : activeAfter >= COMEBACK_MIN_ACTIVE ? "return" : null
    if (!shape || (best && breakDays <= best.breakDays)) continue

    best = {
      breakStart: start,
      breakDays,
      streakDays,
      activeAfter,
      windowDays: window.length,
      shape,
      dates: {
        breakStart: days[start].date,
        breakEnd: days[i - 1].date,
        until: shape === "streak" ? days[end - 1].date : window.at(-1)!.date,
      },
    }
  }
  return best
}

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const
