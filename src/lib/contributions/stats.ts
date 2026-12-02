import type { ContributionDay, ContributionWeek } from "./types"

export type YearStats = {
  activeDays: number
  longestStreak: number
  bestDay: ContributionDay | null
  firstDate: string | null
  lastDate: string | null
}

/** Every day that has happened, in order. Future days of a calendar year are left out. */
export function flattenDays(weeks: ContributionWeek[]): ContributionDay[] {
  return weeks.flatMap((week) => week.days).filter((day) => !day.future)
}

/** Marks days after `today` (UTC) as future. Done outside the cache so it stays current. */
export function markFuture(weeks: ContributionWeek[], today: Date = new Date()): ContributionWeek[] {
  const cutoff = today.toISOString().slice(0, 10)
  return weeks.map((week) => ({
    days: week.days.map((day) => (day.date > cutoff ? { ...day, future: true as const } : day)),
  }))
}

export function computeStats(weeks: ContributionWeek[]): YearStats {
  const days = flattenDays(weeks)
  let activeDays = 0
  let streak = 0
  let longestStreak = 0
  let bestDay: ContributionDay | null = null

  for (const day of days) {
    if (day.count > 0) {
      activeDays += 1
      streak += 1
      longestStreak = Math.max(longestStreak, streak)
      if (!bestDay || day.count > bestDay.count) bestDay = day
    } else {
      streak = 0
    }
  }

  return {
    activeDays,
    longestStreak,
    bestDay,
    firstDate: days[0]?.date ?? null,
    lastDate: days.at(-1)?.date ?? null,
  }
}

/** Intensity bucket 0-4, split on quartiles of the non-zero days like GitHub's graph. */
export function levelThresholds(weeks: ContributionWeek[]): [number, number, number] {
  const counts = flattenDays(weeks)
    .map((day) => day.count)
    .filter((count) => count > 0)
    .sort((a, b) => a - b)
  if (counts.length === 0) return [1, 2, 3]
  const at = (q: number) => counts[Math.min(counts.length - 1, Math.floor(counts.length * q))]
  return [at(0.25), at(0.5), at(0.75)]
}

export function levelFor(count: number, [q1, q2, q3]: [number, number, number]): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0) return 0
  if (count <= q1) return 1
  if (count <= q2) return 2
  if (count <= q3) return 3
  return 4
}

const monthFormat = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" })
const dayFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" })
const fullFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
})

const toDate = (iso: string) => new Date(`${iso}T00:00:00Z`)

export const formatMonth = (iso: string) => monthFormat.format(toDate(iso))
export const formatDay = (iso: string) => dayFormat.format(toDate(iso))
export const formatFullDate = (iso: string) => fullFormat.format(toDate(iso))

/** Month labels positioned on the first week whose Sunday falls in the first 7 days of a month. */
export function monthLabels(weeks: ContributionWeek[]): { week: number; label: string }[] {
  const labels: { week: number; label: string }[] = []
  weeks.forEach((week, index) => {
    const first = week.days[0]
    if (!first || index > weeks.length - 3) return
    const dayOfMonth = Number(first.date.slice(8, 10))
    const label = formatMonth(first.date)
    if (dayOfMonth <= 7 && labels.at(-1)?.label !== label) labels.push({ week: index, label })
  })
  return labels
}
