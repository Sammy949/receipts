import { cacheLife } from "next/cache"

import { ReceiptPrinter } from "@/components/landing/receipt-printer"
import { SeasonTitle } from "@/components/season-title"
import { SiteHeader } from "@/components/site-header"
import { UsernameForm } from "@/components/username-form"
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
      </main>
    </>
  )
}
