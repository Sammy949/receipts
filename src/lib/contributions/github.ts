import "server-only"

import { cacheLife } from "next/cache"

import { demoYear } from "./fixture"
import { languageShares } from "./insights"
import { isYear, periodRange, type Period } from "./period"
import { markFuture } from "./stats"
import type { ContributionYear, LookupError, LookupResult } from "./types"

const ENDPOINT = "https://api.github.com/graphql"

const QUERY = /* GraphQL */ `
  query ($login: String!, $from: DateTime, $to: DateTime) {
    user(login: $login) {
      login
      name
      avatarUrl(size: 160)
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

/** Failures worth retrying soon. Thrown inside the cache so they are never stored. */
class TransientLookupError extends Error {
  constructor(readonly code: Exclude<LookupError, "not_found">) {
    super(code)
  }
}

/**
 * Contribution calendar for a GitHub user over `period`. Never throws: failures come
 * back as a typed error so pages and the image route can render a proper state.
 *
 * Not-found is cached like a result; rate limits and outages are not, so a spike that
 * trips GitHub's limit doesn't leave error cards cached for hours.
 */
export async function getContributionYear(login: string, period: Period): Promise<LookupResult> {
  try {
    const result = await fetchYear(login, period)
    if (!result.ok) return result
    return { ...result, year: { ...result.year, weeks: markFuture(result.year.weeks) } }
  } catch (error) {
    if (error instanceof TransientLookupError) return { ok: false, error: error.code }
    return { ok: false, error: "upstream" }
  }
}

async function fetchYear(login: string, period: Period): Promise<LookupResult> {
  "use cache"
  // A finished year barely changes; the current one and the rolling view do.
  const finished = isYear(period) && Number(period) < new Date().getUTCFullYear()
  if (finished) cacheLife("weeks")
  else cacheLife("hours")

  if (login.toLowerCase() === "demo") return { ok: true, year: demoYear(new Date(), period), source: "fixture" }

  const token = process.env.GITHUB_TOKEN
  if (!token) throw new TransientLookupError("not_configured")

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
    throw new TransientLookupError("upstream")
  }

  if (response.status === 403 || response.status === 429) throw new TransientLookupError("rate_limited")
  if (!response.ok) throw new TransientLookupError("upstream")

  const body = (await response.json()) as GraphQLResponse
  if (body.errors?.some((e) => e.type === "NOT_FOUND")) return { ok: false, error: "not_found" }
  if (body.errors?.some((e) => e.type === "RATE_LIMITED")) throw new TransientLookupError("rate_limited")
  const user = body.data?.user
  if (!user) {
    if (body.errors) throw new TransientLookupError("upstream")
    return { ok: false, error: "not_found" }
  }

  const collection = user.contributionsCollection
  const calendar = collection.contributionCalendar
  const year: ContributionYear = {
    period,
    profile: { login: user.login, name: user.name, avatarUrl: user.avatarUrl },
    total: calendar.totalContributions,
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
