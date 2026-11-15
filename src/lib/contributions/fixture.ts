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
const FIXTURE_END = Date.UTC(2026, 10, 14) // Sat Nov 14 2026

/**
 * A plausible year for the `demo` user: quiet stretches, busy runs, weekends lighter.
 * Used for the landing page example and for working offline without a GitHub token.
 */
export function demoYear(): ContributionYear {
  const random = seeded(2002)
  const end = new Date(FIXTURE_END)
  // GitHub's calendar starts on the Sunday 52 weeks before the current week's Sunday.
  const start = FIXTURE_END - (end.getUTCDay() + 52 * 7) * DAY

  const weeks: ContributionWeek[] = []
  let total = 0
  for (let time = start; time <= FIXTURE_END; time += DAY) {
    const date = new Date(time)
    const weekday = date.getUTCDay()
    if (weekday === 0 || weeks.length === 0) weeks.push({ days: [] })

    const month = date.getUTCMonth()
    const busySeason = month >= 5 && month <= 10 ? 1 : 0.35
    const weekend = weekday === 0 || weekday === 6 ? 0.5 : 1
    const active = random() < 0.62 * busySeason * weekend
    const count = active ? Math.ceil(random() ** 2 * 24 * busySeason) : 0

    total += count
    weeks.at(-1)!.days.push({ date: date.toISOString().slice(0, 10), count, weekday })
  }

  return {
    profile: { login: "demo", name: "Ada Okafor", avatarUrl: null },
    total,
    weeks,
  }
}
