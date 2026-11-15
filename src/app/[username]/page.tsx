import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"

import { SiteHeader } from "@/components/site-header"
import { suggestCaption } from "@/lib/card/caption"
import { parseCardOptions } from "@/lib/card/options"
import { getContributionYear } from "@/lib/contributions/github"
import { normaliseUsername } from "@/lib/username"

import { CardStudio } from "./card-studio"
import { LookupFailed } from "./lookup-failed"

export async function generateMetadata({ params }: PageProps<"/[username]">): Promise<Metadata> {
  const login = normaliseUsername(decodeURIComponent((await params).username))
  if (!login) return {}
  return {
    title: `@${login}`,
    openGraph: { images: [{ url: `/api/card/${login}`, width: 1600, height: 900 }] },
    twitter: { card: "summary_large_image", images: [`/api/card/${login}`] },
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

  const query = await searchParams
  const options = parseCardOptions({
    get: (name) => {
      const value = query[name]
      return typeof value === "string" ? value : null
    },
  })

  const result = await getContributionYear(login)
  if (!result.ok) return <LookupFailed login={login} error={result.error} />

  return (
    <CardStudio
      login={result.year.profile.login}
      initialOptions={options}
      caption={suggestCaption(result.year)}
      isDemo={result.source === "fixture"}
    />
  )
}

function StudioSkeleton() {
  return (
    <div className="pt-8" aria-busy="true" aria-label="Loading card">
      <div className="h-8 w-48 rounded-md bg-card" />
      <div className="mt-6 aspect-video w-full rounded-xl border border-border bg-card" />
    </div>
  )
}
