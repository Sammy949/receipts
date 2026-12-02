import Link from "next/link"

import { Mark } from "@/components/brand/mark"

/** Sticks to the top; a translucent bar so the page reads through it as it scrolls. */
export function SiteHeader() {
  return (
    <div className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <header className="mx-auto flex h-14 w-full max-w-6xl items-center px-4 sm:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 rounded-md text-[17px] font-medium tracking-tight transition-opacity hover:opacity-80 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <Mark size={20} className="text-accent-brand" />
          receipts
        </Link>
      </header>
    </div>
  )
}
