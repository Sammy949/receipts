import "server-only"

import { cacheLife } from "next/cache"

import { demoYear } from "./fixture"
import { languageShares } from "./insights"
import { isYear, periodRange, type Period } from "./period"
import { markFuture } from "./stats"
import type { ContributionYear, LookupResult } from "./types"

const ENDPOINT = "https://api.github.com/graphql"

const QUERY = /* GraphQL */ `
  query ($login: String!, $from: DateTime, $to: DateTime) {
    user(login: $login) {
      login
      name
      avatarUrl(size: 160)
      createdAt
      contributionsCollection(from: $from, to: $to) {
        totalCommitContributions
        totalPullRequestContributions
        totalPullRequestReviewContributions
        totalIssueContributions
        restrictedContributionsCount
        commitContributionsByRepository(maxRepositories: 100) {
          contributions {
            totalCount
          }
          repository {
            primaryLanguage {
              name
            }
          }
        }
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
      createdAt: string
      contributionsCollection: {
        totalCommitContributions: number
        totalPullRequestContributions: number
        totalPullRequestReviewContributions: number
        totalIssueContributions: number
        restrictedContributionsCount: number
        commitContributionsByRepository: {
          contributions: { totalCount: number }
          repository: { primaryLanguage: { name: string } | null }
        }[]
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
 * Contribution calendar for a GitHub user over `period`. Never throws: failures come
 * back as a typed error so pages and the image route can render a proper state.
 */
export async function getContributionYear(login: string, period: Period): Promise<LookupResult> {
  const result = await cachedLookup(login, period)
  if (!result.ok) return result
  // Marked outside the cache so "today" stays current between refreshes.
  return { ...result, year: { ...result.year, weeks: markFuture(result.year.weeks) } }
}

/**
 * The cache picks its lifetime from the outcome. Rate limits and outages are kept for
 * at most a minute (`seconds`), so a spike that trips GitHub's limit doesn't leave
 * error cards cached for hours. Errors are returned, never thrown: a thrown error
 * loses its class crossing the cache boundary in production, which turned every
 * failure into "upstream".
 */
async function cachedLookup(login: string, period: Period): Promise<LookupResult> {
  "use cache"
  let result = await lookup(login, period)
  // GitHub sometimes times out on big accounts' heavy queries and answers with an error
  // that clears on the next try. One retry turns that hiccup into a card, not a 502.
  if (!result.ok && result.error === "upstream") {
    await new Promise((resolve) => setTimeout(resolve, 600))
    result = await lookup(login, period)
  }
  const finished = isYear(period) && Number(period) < new Date().getUTCFullYear()
  if (!result.ok && result.error !== "not_found") cacheLife("seconds")
  else if (finished) cacheLife("weeks")
  else cacheLife("hours")
  return result
}

async function lookup(login: string, period: Period): Promise<LookupResult> {
  if (login.toLowerCase() === "demo") return { ok: true, year: demoYear(new Date(), period), source: "fixture" }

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
      body: JSON.stringify({ query: QUERY, variables: { login, ...periodRange(period) } }),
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

  const collection = user.contributionsCollection
  const calendar = collection.contributionCalendar
  const year: ContributionYear = {
    period,
    profile: { login: user.login, name: user.name, avatarUrl: user.avatarUrl },
    total: calendar.totalContributions,
    joined: new Date(user.createdAt).getUTCFullYear(),
    weeks: calendar.weeks.map((week) => ({
      days: week.contributionDays.map((day) => ({
        date: day.date,
        count: day.contributionCount,
        weekday: day.weekday,
      })),
    })),
    work: {
      publicCommits: collection.totalCommitContributions,
      privateCount: collection.restrictedContributionsCount,
      pullRequests: collection.totalPullRequestContributions,
      reviews: collection.totalPullRequestReviewContributions,
      issues: collection.totalIssueContributions,
      languages: languageShares(
        collection.commitContributionsByRepository.map((entry) => ({
          name: entry.repository.primaryLanguage?.name ?? null,
          commits: entry.contributions.totalCount,
        })),
      ),
    },
  }
  return { ok: true, year, source: "github" }
}
