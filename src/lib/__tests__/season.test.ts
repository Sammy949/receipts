import { describe, expect, test } from "bun:test"

import { receiptRows } from "../card/receipt-card"
import { demoYear } from "../contributions/fixture"
import { stackInsight, timeOffInsight } from "../contributions/insights"
import { LANGUAGE_YEARS } from "../contributions/language-years"
import { defaultPeriod, parsePeriod, periodRange } from "../contributions/period"
import { computeStats, flattenDays, markFuture } from "../contributions/stats"
import type { ContributionWeek, ContributionYear, WorkMix } from "../contributions/types"
import { buildPalette } from "../palette"

const utc = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d))

function weeksFrom(counts: number[], start = Date.UTC(2026, 0, 4)): ContributionWeek[] {
  const weeks: ContributionWeek[] = []
  counts.forEach((count, i) => {
    if (i % 7 === 0) weeks.push({ days: [] })
    const date = new Date(start + i * 86_400_000).toISOString().slice(0, 10)
    weeks.at(-1)!.days.push({ date, count, weekday: i % 7 })
  })
  return weeks
}

const yearWith = (work: Partial<WorkMix>, counts: number[] = []): ContributionYear => ({
  period: "2026",
  profile: { login: "t", name: null, avatarUrl: null },
  total: counts.reduce((a, b) => a + b, 0),
  weeks: weeksFrom(counts),
  work: { publicCommits: 0, privateCount: 0, pullRequests: 0, reviews: 0, issues: 0, languages: [], ...work },
})

const repeat = (n: number, value: number) => Array<number>(n).fill(value)

describe("periods", () => {
  test("December is this year's recap, January last year's, otherwise rolling", () => {
    expect(defaultPeriod(utc(2026, 12, 1))).toBe("2026")
    expect(defaultPeriod(utc(2027, 1, 15))).toBe("2026")
    expect(defaultPeriod(utc(2026, 6, 10))).toBe("12m")
  })

  test("only real years up to now are accepted; anything else falls back to the default", () => {
    const today = utc(2026, 12, 1)
    expect(parsePeriod("2025", today)).toBe("2025")
    expect(parsePeriod("12m", today)).toBe("12m")
    expect(parsePeriod("2027", today)).toBe("2026")
    expect(parsePeriod("2007", today)).toBe("2026")
    expect(parsePeriod("banana", today)).toBe("2026")
  })

  test("a year asks GitHub for Jan 1 to Dec 31; rolling asks for its default", () => {
    expect(periodRange("2026")).toEqual({ from: "2026-01-01T00:00:00Z", to: "2026-12-31T23:59:59Z" })
    expect(periodRange("12m")).toBeUndefined()
  })
})

describe("future days", () => {
  test("days after today are marked and left out of every stat", () => {
    const weeks = markFuture(weeksFrom(repeat(14, 1)), utc(2026, 1, 10))
    expect(flattenDays(weeks).map((d) => d.date).at(-1)).toBe("2026-01-10")
    expect(computeStats(weeks).activeDays).toBe(7)
  })

  test("the demo year covers the whole calendar year but stops counting at today", () => {
    const year = demoYear(utc(2026, 12, 1), "2026")
    const weeks = markFuture(year.weeks, utc(2026, 12, 1))
    expect(weeks.flatMap((w) => w.days).length).toBe(365)
    expect(flattenDays(weeks).length).toBe(335)
    expect(weeks.flatMap((w) => w.days).filter((d) => d.future).every((d) => d.count === 0)).toBe(true)
  })
})

describe("stackInsight", () => {
  test("averages first-appeared years weighted by use", () => {
    const year = yearWith({
      publicCommits: 100,
      languages: [
        { name: "C", commits: 50 }, // 1972
        { name: "TypeScript", commits: 50 }, // 2012
      ],
    })
    const insight = stackInsight(year, LANGUAGE_YEARS)!
    expect(insight.year).toBe(1992)
    expect(insight.oldest).toMatchObject({ name: "C", year: 1972 })
    expect(insight.newest).toMatchObject({ name: "TypeScript", year: 2012 })
  })

  test("languages without a sourced year are left out, not guessed", () => {
    const year = yearWith({
      publicCommits: 100,
      languages: [
        { name: "Go", commits: 80 },
        { name: "Jupyter Notebook", commits: 20 },
      ],
    })
    expect(stackInsight(year, LANGUAGE_YEARS)?.year).toBe(2009)
  })

  test("hidden when too much of the work has no known year", () => {
    const year = yearWith({
      publicCommits: 100,
      languages: [
        { name: "Jupyter Notebook", commits: 60 },
        { name: "Python", commits: 40 },
      ],
    })
    expect(stackInsight(year, LANGUAGE_YEARS)).toBeNull()
  })

  test("Rust counts from its public release, not its 2006 start", () => {
    expect(LANGUAGE_YEARS.Rust).toBe(2012)
    expect(LANGUAGE_YEARS.Ruby).toBe(1995)
  })
})

describe("timeOffInsight", () => {
  test("counts days off so far, weekends among them, and the longest break", () => {
    // 3 weeks active, 2 weeks off, 2 weeks active.
    const counts = [...repeat(21, 1), ...repeat(14, 0), ...repeat(14, 1)]
    const insight = timeOffInsight(weeksFrom(counts))!
    expect(insight.daysOff).toBe(14)
    expect(insight.weekendDaysOff).toBe(4)
    expect(insight.longestBreak).toMatchObject({ days: 14, from: "2026-01-25" })
    expect(insight.comeback).toMatchObject({ breakDays: 14, shape: "streak" })
  })

  test("future days never count as time off", () => {
    const weeks = markFuture(weeksFrom([...repeat(35, 1), ...repeat(28, 0)]), utc(2026, 2, 7))
    expect(timeOffInsight(weeks)?.daysOff).toBe(0)
  })

  test("hidden for very quiet years", () => {
    expect(timeOffInsight(weeksFrom([...repeat(29, 1), ...repeat(300, 0)]))).toBeNull()
  })
})

describe("receiptRows", () => {
  test("lists what happened and leaves out what didn't", () => {
    const rows = receiptRows(yearWith({ publicCommits: 12, reviews: 0, languages: [{ name: "Go", commits: 12 }] }, repeat(40, 1)))
    const labels = rows.map((r) => r.label)
    expect(labels).toContain("Days active")
    expect(labels).toContain("Top language")
    expect(labels).not.toContain("Stack born") // read as confusing on the receipt; the stack card keeps it
    expect(labels).not.toContain("Code reviews")
    expect(labels).not.toContain("Private work")
  })
})

describe("text on the accent", () => {
  test("white on orange; dark where white can't reach 3:1", () => {
    expect(buildPalette("#e0623a", "dark").onAccent).toBe("#ffffff")
    expect(buildPalette("#e0623a", "light").onAccent).toBe("#ffffff")
    expect(buildPalette("#d4a72c", "dark").onAccent).not.toBe("#ffffff")
  })
})
