import { RollingYear } from "@/components/landing/rolling-year"
import { isYear, type Period } from "@/lib/contributions/period"
import { cn } from "@/lib/utils"

/**
 * "Your (2026) receipt": the season's name, with the year set in the accent pill the
 * receipt card uses. The rolling view reads "Your (last 12 months) receipt".
 * `stacked` sets it on three lines with a full stop, as the landing headline. `owner`
 * names whose receipt it is ("@demo's"), for a person's page, which anyone with the
 * link can open: "Your" would be wrong for every visitor but one. `rolling` counts the
 * year up on arrival (landing only).
 */
export function SeasonTitle({
  period,
  stacked = false,
  owner,
  rolling = false,
  className,
}: {
  period: Period
  stacked?: boolean
  owner?: string
  rolling?: boolean
  className?: string
}) {
  const whose = owner ? `@${owner}\u2019s` : "Your"
  const pill = (
    <span className="inline-flex w-fit items-center rounded-full bg-accent-brand px-[0.36em] pb-[0.06em] leading-[1.15] text-white">
      {isYear(period) ? rolling ? <RollingYear year={Number(period)} /> : period : "last 12 months"}
    </span>
  )
  if (stacked) {
    return (
      <span className={cn("flex flex-col items-start gap-y-[0.08em]", className)}>
        <span>{whose}</span>
        {pill}
        <span>receipt.</span>
      </span>
    )
  }
  return (
    <span className={cn("inline-flex flex-wrap items-center gap-x-[0.28em] gap-y-1", className)}>
      <span>{whose}</span>
      {pill}
      <span>receipt</span>
    </span>
  )
}
