import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { connection } from "next/server"
import { Suspense } from "react"

import { SiteHeader } from "@/components/site-header"
import { getContributionYear } from "@/lib/contributions/github"
import { defaultPeriod } from "@/lib/contributions/period"
import { normaliseUsername } from "@/lib/username"

import { LookupFailed } from "../../lookup-failed"
import { SplitActions } from "./split-actions"

type Props = { params: Promise<{ username: string; other: string }> }

async function pair(params: Props["params"]) {
  const { username, other } = await params
  const a = normaliseUsername(decodeURIComponent(username))
  const b = normaliseUsername(decodeURIComponent(other))
  return a && b ? { a, b } : null
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const logins = await pair(params)
  if (!logins) return {}
  const image = `/api/split/${logins.a}/${logins.b}`
  return {
    title: `@${logins.a} × @${logins.b}`,
    description: "Two GitHub years on one receipt, item by item.",
    openGraph: { images: [{ url: image, width: 1600, height: 900 }] },
    twitter: { card: "summary_large_image", images: [image] },
  }
}

export default function SplitPage({ params }: Props) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pb-16 sm:px-8">
        <Suspense fallback={<div className="mt-10 aspect-video w-full rounded-xl border border-border bg-card" />}>
          <Split params={params} />
        </Suspense>
      </main>
    </>
  )
}

async function Split({ params }: Props) {
  const logins = await pair(params)
  if (!logins) notFound()
  await connection()
  // Check both exist before showing anything, so a typo gets a clear message.
  const period = defaultPeriod()
  const [left, right] = await Promise.all([getContributionYear(logins.a, period), getContributionYear(logins.b, period)])
  if (!left.ok) return <LookupFailed login={logins.a} error={left.error} />
  if (!right.ok) return <LookupFailed login={logins.b} error={right.error} />
  const a = left.year.profile.login
  const b = right.year.profile.login
  return (
    <div className="pt-8">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <h1 className="text-[28px] leading-tight font-medium tracking-tight sm:text-4xl">
          <span className="font-mono">@{a}</span> × <span className="font-mono">@{b}</span>
        </h1>
        <p className="text-sm text-muted-foreground">Split the bill: two years, item by item.</p>
      </div>
      <div className="mt-6 overflow-hidden rounded-xl border border-border bg-card">
        {/* eslint-disable-next-line @next/next/no-img-element -- the split route returns a sized PNG */}
        <img src={`/api/split/${a}/${b}`} width={1600} height={900} alt={`@${a} and @${b}'s years side by side on one receipt`} className="aspect-video h-auto w-full" />
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <SplitActions a={a} b={b} />
        <Link href={`/${b}/vs/${a}`} className="rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground">
          Swap sides
        </Link>
        <Link href={`/${a}`} className="rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground">
          @{a}&apos;s receipt
        </Link>
        <Link href={`/${b}`} className="rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground">
          @{b}&apos;s receipt
        </Link>
      </div>
    </div>
  )
}
