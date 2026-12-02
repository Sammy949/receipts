import { describe, expect, test } from "bun:test"

import { availableCards } from "../card/set"
import { demoYear } from "../contributions/fixture"
import { comebackInsight, languageInsight, languageShares, weekInsight } from "../contributions/insights"
import type { ContributionWeek, ContributionYear, WorkMix } from "../contributions/types"

/** Weeks from a flat list of daily counts, starting on a Sunday. */
function weeksFrom(counts: number[]): ContributionWeek[] {
  const weeks: ContributionWeek[] = []
  counts.forEach((count, i) => {
    if (i % 7 === 0) weeks.push({ days: [] })
    const date = new Date(Date.UTC(2026, 0, 4) + i * 86_400_000).toISOString().slice(0, 10)
    weeks.at(-1)!.days.push({ date, count, weekday: i % 7 })
  })
  return weeks
}

const yearWith = (work: Partial<WorkMix>, counts: number[] = []): ContributionYear => ({
  period: "12m",
  profile: { login: "t", name: null, avatarUrl: null },
  total: counts.reduce((a, b) => a + b, 0),
  weeks: weeksFrom(counts),
  work: { publicCommits: 0, privateCount: 0, pullRequests: 0, reviews: 0, issues: 0, languages: [], ...work },
})

const repeat = (n: number, value: number) => Array<number>(n).fill(value)

describe("languageShares", () => {
  test("merges repos by language, drops non-languages and unknowns, largest first", () => {
    const shares = languageShares([
      { name: "TypeScript", commits: 5 },
      { name: null, commits: 50 },
      { name: "Markdown", commits: 40 },
      { name: "Python", commits: 8 },
      { name: "TypeScript", commits: 6 },
    ])
    expect(shares).toEqual([
      { name: "TypeScript", commits: 11 },
      { name: "Python", commits: 8 },
    ])
  })
})

describe("languageInsight", () => {
  test("hidden below 10 commits with a language", () => {
    expect(languageInsight(yearWith({ publicCommits: 9, languages: [{ name: "Go", commits: 9 }] }))).toBeNull()
  })

  test("top three plus Other, shares sum to 1", () => {
    const insight = languageInsight(
      yearWith({
        publicCommits: 100,
        languages: [
          { name: "A", commits: 50 },
          { name: "B", commits: 25 },
          { name: "C", commits: 15 },
          { name: "D", commits: 10 },
        ],
      }),
    )!
    expect(insight.top.name).toBe("A")
    expect(insight.slices.map((s) => s.name)).toEqual(["A", "B", "C", "Other"])
    expect(insight.slices.reduce((sum, s) => sum + s.share, 0)).toBeCloseTo(1)
    expect(insight.mostlyPrivate).toBe(false)
  })

  test("no Other slice when three languages cover everything", () => {
    const insight = languageInsight(yearWith({ publicCommits: 20, languages: [{ name: "A", commits: 20 }] }))!
    expect(insight.slices).toEqual([{ name: "A", share: 1 }])
  })

  test("flags a mostly private year", () => {
    const insight = languageInsight(
      yearWith({ publicCommits: 39, privateCount: 8443, languages: [{ name: "JavaScript", commits: 39 }] }),
    )!
    expect(insight.mostlyPrivate).toBe(true)
  })
})

describe("weekInsight", () => {
  test("hidden under 30 active days", () => {
    expect(weekInsight(weeksFrom(repeat(29, 1)))).toBeNull()
  })

  test("finds the busiest weekday and the weekend share", () => {
    // Five weeks: 1 a day, plus 7 extra on every Wednesday.
    const counts = repeat(35, 1).map((c, i) => (i % 7 === 3 ? c + 7 : c))
    const insight = weekInsight(weeksFrom(counts))!
    expect(insight.top).toBe(3)
    expect(insight.topShare).toBeCloseTo(40 / 70)
    expect(insight.weekendShare).toBeCloseTo(10 / 70)
  })
})

describe("comebackInsight", () => {
  test("a break followed by days in a row reads as a streak", () => {
    const insight = comebackInsight(weeksFrom([...repeat(10, 1), ...repeat(20, 0), ...repeat(6, 2), ...repeat(5, 0)]))!
    expect(insight).toMatchObject({ breakStart: 10, breakDays: 20, streakDays: 6, shape: "streak" })
    expect(insight.dates.breakStart).toBe("2026-01-14")
  })

  test("a patchy but real return reads as 'back on N of the next 30'", () => {
    const back = repeat(30, 0).map((_, i) => (i % 3 === 0 ? 1 : 0)) // 10 of 30
    const insight = comebackInsight(weeksFrom([...repeat(5, 1), ...repeat(15, 0), ...back]))!
    expect(insight).toMatchObject({ breakDays: 15, shape: "return", activeAfter: 10, windowDays: 30 })
  })

  test("ignores breaks shorter than 14 days and weak returns", () => {
    expect(comebackInsight(weeksFrom([...repeat(5, 1), ...repeat(13, 0), ...repeat(10, 1)]))).toBeNull()
    const weak = repeat(30, 0).map((_, i) => (i % 5 === 0 ? 1 : 0)) // 6 of 30, no run
    expect(comebackInsight(weeksFrom([...repeat(5, 1), ...repeat(20, 0), ...weak]))).toBeNull()
  })

  test("ignores empty stretches at the start and at the end", () => {
    expect(comebackInsight(weeksFrom([...repeat(40, 0), ...repeat(10, 1)]))).toBeNull()
    expect(comebackInsight(weeksFrom([...repeat(10, 1), ...repeat(40, 0)]))).toBeNull()
  })

  test("picks the longest qualifying break", () => {
    const counts = [...repeat(3, 1), ...repeat(15, 0), ...repeat(6, 1), ...repeat(25, 0), ...repeat(6, 1)]
    expect(comebackInsight(weeksFrom(counts))?.breakDays).toBe(25)
  })
})

describe("availableCards", () => {
  test("the demo year shows every card, so the sample can show off the set", () => {
    expect(availableCards(demoYear(new Date(Date.UTC(2026, 11, 1))))).toEqual(["year", "language", "stack", "week", "timeoff", "receipt"])
  })

  test("a quiet year still gets its main card", () => {
    expect(availableCards(yearWith({}, repeat(60, 0)))).toEqual(["year", "receipt"])
  })
})
