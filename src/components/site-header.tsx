import Link from "next/link"

import { Mark } from "@/components/brand/mark"

export function SiteHeader() {
  return (
    <header className="mx-auto flex h-16 w-full max-w-6xl items-center px-4 sm:px-8">
      <Link
        href="/"
        className="inline-flex items-center gap-2.5 rounded-md text-[17px] font-medium tracking-tight transition-opacity hover:opacity-80 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <Mark size={20} className="text-accent-brand" />
        receipts
      </Link>
    </header>
  )
}
