import { describe, expect, test } from "bun:test"

import { demoYear } from "../contributions/fixture"
import { computeStats, levelFor, levelThresholds, monthLabels } from "../contributions/stats"
import type { ContributionWeek } from "../contributions/types"
import { buildPalette, mix, parseHex } from "../palette"
import { normaliseUsername } from "../username"

const week = (counts: number[], startDay = 1): ContributionWeek => ({
  days: counts.map((count, i) => ({
    date: `2026-03-${String(startDay + i).padStart(2, "0")}`,
    count,
    weekday: i,
  })),
})

describe("computeStats", () => {
  test("counts active days, longest run and best day", () => {
    const stats = computeStats([week([1, 2, 0, 5, 5, 5, 0]), week([3, 0, 0, 0, 0, 0, 9], 8)])
    expect(stats.activeDays).toBe(7)
    expect(stats.longestStreak).toBe(3)
    expect(stats.bestDay?.count).toBe(9)
    expect(stats.bestDay?.date).toBe("2026-03-14")
    expect(stats.firstDate).toBe("2026-03-01")
  })

  test("a streak can cross a week boundary", () => {
    expect(computeStats([week([0, 0, 0, 0, 0, 1, 1]), week([1, 1, 0, 0, 0, 0, 0], 8)]).longestStreak).toBe(4)
  })

  test("an empty year has no best day", () => {
    const stats = computeStats([week([0, 0, 0, 0, 0, 0, 0])])
    expect(stats).toMatchObject({ activeDays: 0, longestStreak: 0, bestDay: null })
  })
})

describe("levels", () => {
  test("zero is always level 0 and the busiest day is level 4", () => {
    const weeks = [week([1, 2, 3, 4, 5, 6, 40])]
    const thresholds = levelThresholds(weeks)
    expect(levelFor(0, thresholds)).toBe(0)
    expect(levelFor(1, thresholds)).toBe(1)
    expect(levelFor(40, thresholds)).toBe(4)
  })
})

describe("palette", () => {
  test("parseHex accepts with or without # and rejects junk", () => {
    expect(parseHex("E0623A")).toBe("#e0623a")
    expect(parseHex("#e0623a")).toBe("#e0623a")
    expect(parseHex("#fff")).toBeNull()
    expect(parseHex("red")).toBeNull()
    expect(parseHex(undefined)).toBeNull()
  })

  test("mix endpoints return the inputs", () => {
    expect(mix("#000000", "#ffffff", 0)).toBe("#000000")
    expect(mix("#000000", "#ffffff", 1)).toBe("#ffffff")
    expect(mix("#000000", "#ffffff", 0.5)).toBe("#808080")
  })

  test("ramp gets stronger at every level in both themes", () => {
    for (const theme of ["dark", "light"] as const) {
      const { levels, bg } = buildPalette("#e0623a", theme)
      const distance = (hex: string) => {
        const [a, b] = [hex, bg].map((h) => Number.parseInt(h.slice(1), 16))
        return Math.abs(((a >> 16) & 255) - ((b >> 16) & 255)) + Math.abs(((a >> 8) & 255) - ((b >> 8) & 255)) + Math.abs((a & 255) - (b & 255))
      }
      const d = levels.map(distance)
      for (let i = 1; i < d.length; i++) expect(d[i]).toBeGreaterThan(d[i - 1])
    }
  })
})

describe("normaliseUsername", () => {
  test("accepts handles, @handles and profile URLs", () => {
    expect(normaliseUsername("Sammy949")).toBe("Sammy949")
    expect(normaliseUsername("@octocat ")).toBe("octocat")
    expect(normaliseUsername("https://github.com/octo-cat/repo")).toBe("octo-cat")
  })

  test("rejects invalid logins", () => {
    for (const bad of ["", "-lead", "trail-", "dou--ble", "a".repeat(40), "has space", "../etc"]) {
      expect(normaliseUsername(bad)).toBeNull()
    }
  })
})

describe("demo fixture", () => {
  test("is deterministic and shaped like GitHub's calendar", () => {
    const a = demoYear()
    const b = demoYear()
    expect(a).toEqual(b)
    expect(a.weeks.length).toBe(53)
    expect(a.weeks.at(-1)!.days.at(-1)!.date).toBe("2026-11-14")
    expect(a.weeks[0].days[0].weekday).toBe(0)
    expect(a.total).toBe(a.weeks.flatMap((w) => w.days).reduce((s, d) => s + d.count, 0))
    expect(monthLabels(a.weeks).length).toBeGreaterThanOrEqual(10)
  })
})
