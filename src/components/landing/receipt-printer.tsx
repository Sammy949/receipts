"use client"

import { useEffect, useRef, useState } from "react"

import { cn } from "@/lib/utils"

/* eslint-disable @next/next/no-img-element -- the card route returns a sized PNG */

/** Stepper-motor feed: short eased pushes with tiny holds between them. */
function feedFrames(steps: number): Keyframe[] {
  const frames: Keyframe[] = []
  for (let i = 0; i <= steps; i++) {
    const p = i / steps
    frames.push({ transform: `translateY(${(-100 + 100 * p).toFixed(2)}%)`, offset: p, easing: "cubic-bezier(.2,.8,.2,1)" })
  }
  return frames
}

/**
 * A small thermal printer that feeds the sample receipt out once, on arrival.
 *
 * Built from layered gradients so it reads as a moulded object: a lid with a seam, a
 * darker front face, a status light that goes amber while printing and green when done,
 * and a serrated tear bar over the paper exit. While the paper moves, the print head
 * glows and the paper carries a faint colour split that settles when it stops.
 * Without JavaScript, or with reduced motion, the paper is simply there.
 */
export function ReceiptPrinter() {
  const paperRef = useRef<HTMLDivElement>(null)
  const [printing, setPrinting] = useState(false)

  useEffect(() => {
    const paper = paperRef.current
    if (!paper || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const feed = paper.animate(feedFrames(22), { duration: 2600, delay: 400, fill: "backwards" })
    // Status light and head glow follow the motor, not a guessed timer.
    const start = setTimeout(() => setPrinting(true), 400)
    feed.finished.then(() => setPrinting(false)).catch(() => {})
    return () => {
      clearTimeout(start)
      feed.cancel()
    }
  }, [])

  return (
    <figure className="relative mx-auto w-full max-w-[440px]">
      {/* Ground shadow under the printer. */}
      <div aria-hidden className="absolute inset-x-6 top-[78px] h-6 rounded-[50%] bg-black/60 blur-xl" />

      <div aria-hidden className="relative z-20">
        {/* Lid: lighter, curved, with the paper-roll seam across it. */}
        <div className="relative h-[46px] rounded-t-[22px] border border-b-0 border-white/[0.07] bg-[linear-gradient(180deg,#3a3732_0%,#2b2925_70%,#262420_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.10)]">
          <div className="absolute inset-x-10 bottom-[9px] h-px bg-black/50 shadow-[0_1px_0_rgba(255,255,255,0.06)]" />
          {/* Status light and feed button. */}
          <div className="absolute top-[14px] right-6 flex items-center gap-3">
            <span
              className={cn(
                "size-[7px] rounded-full transition-colors duration-300",
                printing
                  ? "animate-pulse bg-amber-400 shadow-[0_0_8px_2px_rgba(251,191,36,0.55)]"
                  : "bg-emerald-400 shadow-[0_0_6px_1px_rgba(52,211,153,0.45)]",
              )}
            />
            <span className="h-[10px] w-6 rounded-full bg-[linear-gradient(180deg,#24221e,#3a3732)] shadow-[inset_0_1px_1px_rgba(0,0,0,0.6),0_1px_0_rgba(255,255,255,0.06)]" />
          </div>
        </div>

        {/* Front face: darker, with the paper exit along its bottom edge. */}
        <div className="relative h-[40px] rounded-b-[14px] border border-t-0 border-white/[0.05] bg-[linear-gradient(180deg,#22201c_0%,#1b1a17_100%)] shadow-[0_18px_28px_-12px_rgba(0,0,0,0.7)]">
          {/* Exit slot. */}
          <div className="absolute inset-x-7 bottom-[11px] h-[7px] rounded-full bg-[#0b0a09] shadow-[inset_0_2px_3px_rgba(0,0,0,0.9),0_1px_0_rgba(255,255,255,0.05)]" />
          {/* Print head glow, visible through the slot while printing. */}
          <div
            className={cn(
              "absolute inset-x-12 bottom-[13px] h-[2px] rounded-full bg-orange-300/80 blur-[1.5px] transition-opacity duration-200",
              printing ? "animate-pulse opacity-100" : "opacity-0",
            )}
          />
        </div>
      </div>

      {/* The paper hangs from the slot; this wrapper clips it so it emerges. The demo paper
          ends at row 1302 of its 1400px transparent canvas, hence the 800/1306 crop. */}
      <div className="relative z-10 mx-11 -mt-[13px] overflow-hidden pb-6">
        {/* Serrated tear bar in front of the paper, and the lip shadow it casts. */}
        <svg aria-hidden className="absolute inset-x-0 top-0 z-20 h-[6px] w-full" preserveAspectRatio="none" viewBox="0 0 100 6">
          <defs>
            <linearGradient id="tear-bar" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#8f8a80" />
              <stop offset="1" stopColor="#4a4740" />
            </linearGradient>
          </defs>
          <path
            fill="url(#tear-bar)"
            d={`M0 0H100V3${Array.from({ length: 50 }, (_, i) => `L${100 - i * 2 - 1} 6L${100 - i * 2 - 2} 3`).join("")}Z`}
          />
        </svg>
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-7 bg-gradient-to-b from-black/55 to-transparent" />

        <div ref={paperRef}>
          <div
            className={cn(
              "relative aspect-[800/1306] w-full overflow-hidden transition-[filter] duration-500",
              printing
                ? "[filter:drop-shadow(1.5px_0_0_rgba(255,64,96,0.35))_drop-shadow(-1.5px_0_0_rgba(64,200,255,0.35))]"
                : "drop-shadow-[0_18px_22px_rgba(0,0,0,0.45)]",
            )}
          >
            <img
              src="/api/card/demo?card=receipt&format=paper"
              width={800}
              height={1400}
              alt="A sample receipt for @demo: days active, longest run, pull requests, days off GitHub, top language and the total, with a QR code to the full year."
              className="absolute top-0 left-0 h-auto w-full"
            />
          </div>
        </div>
      </div>
      <figcaption className="mt-1 text-sm text-muted-foreground">
        A sample receipt for <span className="font-mono">@demo</span>.
      </figcaption>
    </figure>
  )
}
