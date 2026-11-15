import { SiteHeader } from "@/components/site-header"
import { UsernameForm } from "@/components/username-form"

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pb-16 sm:px-8">
        <section className="max-w-xl pt-12 sm:pt-20">
          <h1 className="text-3xl font-medium tracking-tight sm:text-4xl">Nothing here.</h1>
          <p className="mt-4 text-[17px] leading-relaxed text-muted-foreground">
            That isn&apos;t a GitHub username or a page we have. Try a username instead.
          </p>
          <div className="mt-8">
            <UsernameForm />
          </div>
        </section>
      </main>
    </>
  )
}
