import { isYear, type Period } from "@/lib/contributions/period"
import { cn } from "@/lib/utils"

/**
 * "Your (2026) receipt": the season's name, with the year set in the accent pill the
 * receipt card uses. The rolling view reads "Your (last 12 months) receipt".
 * `stacked` sets it on three lines with a full stop, as the landing headline.
 */
export function SeasonTitle({ period, stacked = false, className }: { period: Period; stacked?: boolean; className?: string }) {
  const pill = (
    <span className="inline-flex w-fit items-center rounded-full bg-accent-brand px-[0.36em] pb-[0.06em] leading-[1.15] text-white">
      {isYear(period) ? period : "last 12 months"}
    </span>
  )
  if (stacked) {
    return (
      <span className={cn("flex flex-col items-start gap-y-[0.08em]", className)}>
        <span>Your</span>
        {pill}
        <span>receipt.</span>
      </span>
    )
  }
  return (
    <span className={cn("inline-flex flex-wrap items-center gap-x-[0.28em] gap-y-1", className)}>
      <span>Your</span>
      {pill}
      <span>receipt</span>
    </span>
  )
}
