import "server-only"

import { cacheLife } from "next/cache"

import { demoYear } from "./fixture"
import type { ContributionYear, LookupResult } from "./types"

const ENDPOINT = "https://api.github.com/graphql"

const QUERY = /* GraphQL */ `
  query ($login: String!) {
    user(login: $login) {
      login
      name
      avatarUrl(size: 160)
      contributionsCollection {
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              weekday
            }
          }
        }
      }
    }
  }
`

type GraphQLResponse = {
  data?: {
    user: {
      login: string
      name: string | null
      avatarUrl: string
      contributionsCollection: {
        contributionCalendar: {
          totalContributions: number
          weeks: { contributionDays: { date: string; contributionCount: number; weekday: number }[] }[]
        }
      }
    } | null
  }
  errors?: { type?: string; message: string }[]
}

/**
 * Last-year contribution calendar for a GitHub user. Never throws: failures come back
 * as a typed error so pages and the image route can render a proper state.
 */
export async function getContributionYear(login: string): Promise<LookupResult> {
  "use cache"
  cacheLife("hours")

  if (login.toLowerCase() === "demo") return { ok: true, year: demoYear(), source: "fixture" }

  const token = process.env.GITHUB_TOKEN
  if (!token) return { ok: false, error: "not_configured" }

  let response: Response
  try {
    response = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "User-Agent": "receipts",
      },
      body: JSON.stringify({ query: QUERY, variables: { login } }),
    })
  } catch {
    return { ok: false, error: "upstream" }
  }

  if (response.status === 403 || response.status === 429) return { ok: false, error: "rate_limited" }
  if (!response.ok) return { ok: false, error: "upstream" }

  const body = (await response.json()) as GraphQLResponse
  if (body.errors?.some((e) => e.type === "NOT_FOUND")) return { ok: false, error: "not_found" }
  if (body.errors?.some((e) => e.type === "RATE_LIMITED")) return { ok: false, error: "rate_limited" }
  const user = body.data?.user
  if (!user) return { ok: false, error: body.errors ? "upstream" : "not_found" }

  const calendar = user.contributionsCollection.contributionCalendar
  const year: ContributionYear = {
    profile: { login: user.login, name: user.name, avatarUrl: user.avatarUrl },
    total: calendar.totalContributions,
    weeks: calendar.weeks.map((week) => ({
      days: week.contributionDays.map((day) => ({
        date: day.date,
        count: day.contributionCount,
        weekday: day.weekday,
      })),
    })),
  }
  return { ok: true, year, source: "github" }
}
