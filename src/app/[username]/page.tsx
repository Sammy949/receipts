import type { Metadata } from "next"
import { headers } from "next/headers"
import { notFound } from "next/navigation"
import { connection } from "next/server"
import { Suspense } from "react"

import { SiteHeader } from "@/components/site-header"
import { suggestCaption } from "@/lib/card/caption"
import { cardQuery, parseCardOptions } from "@/lib/card/options"
import { parseCardKind, withCard } from "@/lib/card/kinds"
import { availableCards } from "@/lib/card/set"
import { getContributionYear } from "@/lib/contributions/github"
import { normaliseUsername } from "@/lib/username"

import { CardStudio } from "./card-studio"
import { LookupFailed } from "./lookup-failed"

const fromQuery = (query: Record<string, string | string[] | undefined>) => ({
  get: (name: string) => {
    const value = query[name]
    return typeof value === "string" ? value : null
  },
})

export async function generateMetadata({ params, searchParams }: PageProps<"/[username]">): Promise<Metadata> {
  const login = normaliseUsername(decodeURIComponent((await params).username))
  if (!login) return {}
  // A link copied from any card in the set unfurls as that card, in its colours.
  const query = fromQuery(await searchParams)
  // The default year depends on today's date, so read it per request.
  await connection()
  let kind = parseCardKind(query.get("card"))
  // A card this year can't support would unfurl as a 404 image; use the main card,
  // the same fallback the page itself makes. The lookup is cached, so this is cheap.
  const parsed = parseCardOptions(query)
  if (kind !== "year") {
    const result = await getContributionYear(login, parsed.period)
    if (!result.ok || !availableCards(result.year).includes(kind)) kind = "year"
  }
  const options = cardQuery(parsed)
  const image = `/api/card/${login}${withCard(options, kind)}`
  return {
    title: `@${login}`,
    openGraph: { images: [{ url: image, width: 1600, height: 900 }] },
    twitter: { card: "summary_large_image", images: [image] },
  }
}

export default function UserPage(props: PageProps<"/[username]">) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pb-16 sm:px-8">
        <Suspense fallback={<StudioSkeleton />}>
          <UserCard {...props} />
        </Suspense>
      </main>
    </>
  )
}

async function UserCard({ params, searchParams }: PageProps<"/[username]">) {
  const login = normaliseUsername(decodeURIComponent((await params).username))
  if (!login) notFound()

  const query = fromQuery(await searchParams)
  await connection()
  const options = parseCardOptions(query)

  const result = await getContributionYear(login, options.period)
  if (!result.ok) return <LookupFailed login={login} error={result.error} />

  const cards = availableCards(result.year)
  const requested = parseCardKind(query.get("card"))
  // The caption carries a link back to this page on whichever host served it.
  const host = (await headers()).get("host") ?? "receipts01.vercel.app"
  const link = `${host.startsWith("localhost") ? "http" : "https"}://${host}/${result.year.profile.login}`

  return (
    <CardStudio
      // A different year is a different set of cards; start the studio fresh.
      key={options.period}
      login={result.year.profile.login}
      initialOptions={options}
      cards={cards}
      initialCard={cards.includes(requested) ? requested : "year"}
      autoplayOnArrival={query.get("card") === null && query.get("period") === null}
      years={yearsSince(result.year.joined)}
      caption={suggestCaption(result.year, link)}
      opener={{ name: result.year.profile.name, avatarUrl: result.year.profile.avatarUrl, total: result.year.total }}
      isDemo={result.source === "fixture"}
    />
  )
}

/**
 * Years to offer in the studio: every year from the one the account was created in to
 * this one, newest first, quiet years included. Never before 2008 (GitHub's first year,
 * and the oldest the card route accepts); this year and last if the join year is unknown.
 */
function yearsSince(joined: number | undefined): string[] {
  const now = new Date().getUTCFullYear()
  const first = Math.max(2008, Math.min(joined ?? now - 1, now))
  return Array.from({ length: now - first + 1 }, (_, i) => String(now - i))
}

function StudioSkeleton() {
  return (
    <div className="pt-8" aria-busy="true" aria-label="Loading card">
      <div className="h-8 w-48 rounded-md bg-card" />
      <div className="mt-6 aspect-video w-full rounded-xl border border-border bg-card" />
    </div>
  )
}
