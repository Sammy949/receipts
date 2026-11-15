import Link from "next/link"

import { UsernameForm } from "@/components/username-form"
import type { LookupError } from "@/lib/contributions/types"

const COPY: Record<LookupError, { title: string; body: string }> = {
  not_found: {
    title: "No GitHub account with that name.",
    body: "Check the spelling. It's the name in your profile link, github.com/username.",
  },
  rate_limited: {
    title: "GitHub asked us to slow down.",
    body: "Too many cards were made in a short time. Try again in a few minutes.",
  },
  not_configured: {
    title: "This copy of Receipts can't reach GitHub yet.",
    body: "It needs a GITHUB_TOKEN to look people up. The demo card works without one.",
  },
  upstream: {
    title: "Couldn't reach GitHub just now.",
    body: "That's on their side or ours, not yours. Try again in a moment.",
  },
}

export function LookupFailed({ login, error }: { login: string; error: LookupError }) {
  const copy = COPY[error]
  return (
    <section className="max-w-xl pt-12 sm:pt-20">
      <p className="font-mono text-sm text-muted-foreground">@{login}</p>
      <h1 className="mt-3 text-3xl font-medium tracking-tight sm:text-4xl">{copy.title}</h1>
      <p className="mt-4 text-[17px] leading-relaxed text-muted-foreground">{copy.body}</p>
      <div className="mt-8">
        <UsernameForm defaultValue={error === "not_found" ? login : ""} submitLabel="Try again" />
      </div>
      {error === "not_configured" ? (
        <Link href="/demo" className="text-sm text-foreground underline underline-offset-4 hover:text-accent-brand">
          See the demo card
        </Link>
      ) : null}
    </section>
  )
}
