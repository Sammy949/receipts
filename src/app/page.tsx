import Link from "next/link"

import { SiteHeader } from "@/components/site-header"
import { UsernameForm } from "@/components/username-form"

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pb-16 sm:px-8">
        <section className="pt-12 sm:pt-20">
          <h1 className="max-w-3xl text-[28px] leading-tight font-medium tracking-tight text-balance sm:text-6xl">
            Your GitHub year, on one card anyone can read.
          </h1>
          <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-muted-foreground">
            Type a username and get a clean image of the last twelve months, with plain words for the people in your
            life who don&apos;t code.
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
              src="/api/card/demo"
              width={1600}
              height={900}
              alt="Example card: 1,019 contributions on GitHub in the last year, shown as a grid of orange squares, one per day."
              className="aspect-video h-auto w-full bg-card"
            />
          </Link>
          <figcaption className="mt-3 text-sm text-muted-foreground">
            An example card for <span className="font-mono">@demo</span>. Yours uses your real numbers.
          </figcaption>
        </figure>
      </main>
    </>
  )
}
