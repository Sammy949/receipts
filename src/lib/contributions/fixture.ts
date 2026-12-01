import type { ContributionWeek, ContributionYear } from "./types"

/** Small deterministic PRNG (mulberry32) so the demo card never changes between renders. */
function seeded(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const DAY = 86_400_000

/**
 * A plausible year for the `demo` user: quiet stretches, busy runs, weekends lighter.
 * Used for the landing page example and for working offline without a GitHub token.
 * It rolls with the date like a real calendar; each day's count depends only on that
 * day, so a given date always looks the same.
 */
export function demoYear(today: Date = new Date()): ContributionYear {
  const end = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate())
  // GitHub's calendar starts on the Sunday 52 weeks before the current week's Sunday.
  const start = end - (new Date(end).getUTCDay() + 52 * 7) * DAY

  const weeks: ContributionWeek[] = []
  let total = 0
  for (let time = start; time <= end; time += DAY) {
    const date = new Date(time)
    const random = seeded(time / DAY)
    const weekday = date.getUTCDay()
    if (weekday === 0 || weeks.length === 0) weeks.push({ days: [] })

    const month = date.getUTCMonth()
    const busySeason = month >= 5 && month <= 10 ? 1 : 0.35
    const weekend = weekday === 0 || weekday === 6 ? 0.5 : 1
    // A summer holiday (Aug 4-24) and the run back after it (Aug 25-Sep 14), by calendar
    // date so the comeback card always has something to show.
    const monthDay = (month + 1) * 100 + date.getUTCDate()
    const holiday = monthDay >= 804 && monthDay <= 824
    const runBack = monthDay >= 825 && monthDay <= 914
    const active = !holiday && (runBack || random() < 0.62 * busySeason * weekend)
    const count = active ? Math.max(1, Math.ceil(random() ** 2 * 24 * busySeason)) : 0

    total += count
    weeks.at(-1)!.days.push({ date: date.toISOString().slice(0, 10), count, weekday })
  }

  return {
    profile: { login: "demo", name: "Alex Morgan", avatarUrl: null },
    total,
    weeks,
    work: {
      publicCommits: Math.round(total * 0.62),
      privateCount: Math.round(total * 0.21),
      languages: [
        { name: "TypeScript", commits: Math.round(total * 0.38) },
        { name: "Python", commits: Math.round(total * 0.14) },
        { name: "Go", commits: Math.round(total * 0.06) },
        { name: "CSS", commits: Math.round(total * 0.04) },
      ],
    },
  }
}
