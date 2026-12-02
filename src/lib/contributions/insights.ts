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

/* ---------- My month ---------- */

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"] as const
export const MONTH_MIN_ACTIVE_DAYS = 30

export type MonthInsight = {
  /** Contributions in each calendar month that falls in the period, Jan to Dec. */
  totals: number[]
  /** Month index (0 = January) with the most contributions. */
  top: number
  /** Days in that month. */
  days: number
  /** Its share of everything in the period. */
  share: number
}

/**
 * "August was my month": the busiest calendar month. Hidden for quiet years, where one
 * busy week would decide it. In the rolling view months repeat across the year boundary,
 * so the same month from two years is summed (it's still "my month").
 */
export function monthInsight(weeks: ContributionWeek[]): MonthInsight | null {
  const days = flattenDays(weeks)
  if (days.filter((d) => d.count > 0).length < MONTH_MIN_ACTIVE_DAYS) return null
  const totals = Array<number>(12).fill(0)
  let sum = 0
  let topYear = new Date().getUTCFullYear()
  for (const day of days) {
    totals[Number(day.date.slice(5, 7)) - 1] += day.count
    sum += day.count
  }
  const top = totals.indexOf(Math.max(...totals))
  for (const day of days) if (Number(day.date.slice(5, 7)) - 1 === top) topYear = Number(day.date.slice(0, 4))
  return { totals, top, days: new Date(Date.UTC(topYear, top + 1, 0)).getUTCDate(), share: sum ? totals[top] / sum : 0 }
}

/* ---------- Time off ---------- */

export const TIME_OFF_MIN_ACTIVE_DAYS = 30

export type TimeOffInsight = {
  /** Days so far in the period with nothing on GitHub. */
  daysOff: number
  daysSoFar: number
  weekendDaysOff: number
  /** The longest gap between two active days, if at least a week. */
  longestBreak: { start: number; days: number; from: string; to: string } | null
  /** The comeback after a long break, when there was one (see comebackInsight). */
  comeback: ComebackInsight | null
}

/**
 * Days off GitHub, said as a plain fact rather than a failing. "Off GitHub", never
 * "off": private work without the profile setting would make "days off" untrue.
 * Hidden for very quiet years, where nearly every day would count.
 */
export function timeOffInsight(weeks: ContributionWeek[]): TimeOffInsight | null {
  const days = flattenDays(weeks)
  const active = days.filter((d) => d.count > 0).length
  if (active < TIME_OFF_MIN_ACTIVE_DAYS) return null

  let longestBreak: TimeOffInsight["longestBreak"] = null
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
    const length = i - start
    // Only gaps between two active days: the start may predate someone's year, the
    // end is a break still going.
    if (seenActive && i < days.length && length >= 7 && (!longestBreak || length > longestBreak.days)) {
      longestBreak = { start, days: length, from: days[start].date, to: days[i - 1].date }
    }
  }

  const off = days.filter((d) => d.count === 0)
  return {
    daysOff: off.length,
    daysSoFar: days.length,
    weekendDaysOff: off.filter((d) => d.weekday === 0 || d.weekday === 6).length,
    longestBreak,
    comeback: comebackInsight(weeks),
  }
}
