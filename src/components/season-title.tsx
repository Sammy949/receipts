import { isYear, type Period } from "@/lib/contributions/period"
import { cn } from "@/lib/utils"

/**
 * "Your (2026) receipt": the season's name, with the year set in the accent pill the
 * receipt card uses. The rolling view reads "Your (last 12 months) receipt".
 */
export function SeasonTitle({ period, className }: { period: Period; className?: string }) {
  return (
    <span className={cn("inline-flex flex-wrap items-center gap-x-[0.28em] gap-y-1", className)}>
      <span>Your</span>
      <span className="inline-flex items-center rounded-full bg-accent-brand px-[0.36em] pb-[0.06em] leading-[1.15] text-white">
        {isYear(period) ? period : "last 12 months"}
      </span>
      <span>receipt</span>
    </span>
  )
}
