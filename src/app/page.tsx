import { cacheLife } from "next/cache"

import { ReceiptPrinter } from "@/components/landing/receipt-printer"
import { SeasonTitle } from "@/components/season-title"
import { SiteHeader } from "@/components/site-header"
import { UsernameForm } from "@/components/username-form"
import Link from "next/link"
import { defaultPeriod } from "@/lib/contributions/period"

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
        {/* The headline starts level with the printer's top; the form follows the subtext. */}
        <section className="grid gap-12 pt-6 sm:pt-10 lg:grid-cols-[1.1fr_1fr] lg:items-start lg:gap-16">
          <div className="flex flex-col gap-10 lg:pt-4">
            <div className="w-fit">
              <h1 className="text-[56px] leading-[0.92] font-medium tracking-[-0.045em] sm:text-[104px]">
                <SeasonTitle period={period} stacked rolling />
              </h1>
              <p className="mt-7 text-lg leading-snug text-muted-foreground">
                Your year on GitHub, itemised.
                <span className="block text-foreground">Printed so anyone can read it.</span>
              </p>
            </div>
            <UsernameForm autoFocus />
          </div>
          <ReceiptPrinter />
        </section>

        <FreshPrints />
      </main>
    </>
  )
}

/** Public GitHub accounts whose receipts show what real years look like. */
const FRESH = ["torvalds", "sindresorhus", "yyx990803", "gaearon"]

/**
 * Real receipts, not mock-ups: proof it works on actual accounts, each one a link to
 * that person's full set. A row of four on wide screens, a swipeable strip on phones.
 */
function FreshPrints() {
  return (
    <section aria-labelledby="fresh-heading" className="mt-24">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="fresh-heading" className="font-mono text-xs tracking-[0.25em] text-muted-foreground uppercase">
          Fresh off the printer
        </h2>
        <p className="text-sm text-muted-foreground">Real receipts from public accounts. Tap one for the full set.</p>
      </div>
      <ul className="-mx-4 mt-6 flex snap-x gap-6 overflow-x-auto px-4 pb-4 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
        {FRESH.map((login, i) => (
          <li key={login} className="w-[62%] shrink-0 snap-center sm:w-auto">
            <Link
              href={`/${login}`}
              className="group block rounded-md focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <div
                className="relative aspect-[800/1306] w-full overflow-hidden drop-shadow-[0_16px_18px_rgba(0,0,0,0.45)] transition-transform duration-300 group-hover:-translate-y-1"
                style={{ transform: `rotate(${[-2, 1.5, -1, 2][i]}deg)` }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- the card route returns a sized PNG */}
                <img
                  src={`/api/card/${login}?card=receipt&format=paper`}
                  width={800}
                  height={1400}
                  loading="lazy"
                  alt={`@${login}'s receipt`}
                  className="absolute top-0 left-0 h-auto w-full"
                />
              </div>
              <p className="mt-4 font-mono text-sm text-muted-foreground group-hover:text-foreground">@{login}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
