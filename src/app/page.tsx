import { cacheLife } from "next/cache"

import { ReceiptPrinter } from "@/components/landing/receipt-printer"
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
        <section className="grid items-center gap-12 pt-6 sm:pt-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
          <div>
            <h1 className="text-[40px] leading-[1.05] font-medium tracking-tight sm:text-7xl">
              <SeasonTitle period={period} stacked />
            </h1>
            <p className="mt-6 max-w-lg text-[17px] leading-relaxed text-muted-foreground">
              Your {isYear(period) ? period : "year"} on GitHub, printed as a receipt anyone can read.
            </p>
            <div className="mt-8">
              <UsernameForm autoFocus />
            </div>
          </div>
          <ReceiptPrinter />
        </section>
      </main>
    </>
  )
}
