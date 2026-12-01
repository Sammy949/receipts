import { cacheLife } from "next/cache"
import Link from "next/link"

import { SeasonTitle } from "@/components/season-title"
import { SiteHeader } from "@/components/site-header"
import { UsernameForm } from "@/components/username-form"
import { defaultPeriod, isYear } from "@/lib/contributions/period"

/** The season depends on the date; prerender it and refresh hourly so it turns over on Dec 1. */
async function season() {
  "use cache"
  cacheLife("hours")
  return defaultPeriod()
}

export default async function Home() {
  const period = await season()
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pb-16 sm:px-8">
        <section className="pt-12 sm:pt-20">
          <h1 className="max-w-3xl text-[40px] leading-[1.05] font-medium tracking-tight sm:text-7xl">
            <SeasonTitle period={period} />
          </h1>
          <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-muted-foreground">
            Your GitHub {isYear(period) ? period : "year"}, itemised: the days you showed up, the language you lived in,
            the breaks you took. In plain words for the people in your life who don&apos;t code.
          </p>
          <div className="mt-8">
            <UsernameForm autoFocus />
          </div>
        </section>

        <figure className="mt-10 sm:mt-14">
          <Link
            href="/demo"
            className="block overflow-hidden rounded-xl border border-border transition-colors hover:border-input focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- the card route already returns an optimised PNG */}
            <img
              src="/api/card/demo?card=receipt"
              width={1600}
              height={900}
              alt="Example receipt for a sample account: a till receipt listing days active, longest run, pull requests, days off GitHub and top language, with the total at the bottom."
              className="aspect-video h-auto w-full bg-card"
            />
          </Link>
          <figcaption className="mt-3 text-sm text-muted-foreground">
            A sample receipt for <span className="font-mono">@demo</span>. Yours comes with your real numbers, plus
            cards for your top language, your week, your time off and the year your code was born.
          </figcaption>
        </figure>
      </main>
    </>
  )
}
