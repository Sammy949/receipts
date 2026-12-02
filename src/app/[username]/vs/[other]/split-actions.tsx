"use client"

import { Check, Download, Link2 } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"

/** Download the split receipt (2x) and copy the page's link. */
export function SplitActions({ a, b }: { a: string; b: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <>
      <Button asChild className="h-10 px-4 text-[15px]">
        <a href={`/api/split/${a}/${b}?download=1`} download={`receipts-${a}-vs-${b}.png`}>
          <Download />
          Download PNG
        </a>
      </Button>
      <Button
        variant="ghost"
        className="h-10 px-3 text-[15px]"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(`${window.location.origin}/${a}/vs/${b}`)
            setCopied(true)
            toast.success("Link copied")
            setTimeout(() => setCopied(false), 2000)
          } catch {
            toast.error("Couldn't copy. Select the address and copy it yourself.")
          }
        }}
      >
        {copied ? <Check /> : <Link2 />}
        Copy link
      </Button>
    </>
  )
}
