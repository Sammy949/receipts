import type { ReactNode } from "react"

import { CARD_HEIGHT, CARD_WIDTH, CardHeader, PAD } from "@/lib/card/card"
import {
  WEEKDAYS,
  type ComebackInsight,
  type LanguageInsight,
  type WeekInsight,
} from "@/lib/contributions/insights"
import { flattenDays, formatDay, levelFor, levelThresholds, monthLabels } from "@/lib/contributions/stats"
import type { ContributionYear } from "@/lib/contributions/types"
import type { Palette } from "@/lib/palette"

/*
 * Extra cards for the set. Same canvas, header and type as the main card so they read
 * as one series: a headline in plain words, one picture, and a footnote that says
 * where the number comes from. Written for Satori: flexbox and absolute positioning only.
 */

type Base = { year: ContributionYear; palette: Palette; scale?: number }
type U = (n: number) => number

const CONTENT = CARD_WIDTH - PAD * 2
const mono = { fontFamily: "Geist Mono" }
const num = (n: number) => n.toLocaleString("en-US")
const pct = (share: number) => Math.round(share * 100)

/** Geist at weight 500 runs about 0.55em per character; shrink long headlines to fit one line. */
const fitSize = (text: string, max: number) => Math.min(max, Math.floor(CONTENT / (0.55 * text.length)))

function Frame({ year, palette, u, children }: { year: ContributionYear; palette: Palette; u: U; children: ReactNode }) {
  return (
    <div
      style={{
        width: u(CARD_WIDTH),
        height: u(CARD_HEIGHT),
        display: "flex",
        position: "relative",
        background: palette.bg,
        color: palette.fg,
        fontFamily: "Geist",
      }}
    >
      <CardHeader year={year} palette={palette} u={u} />
      {children}
    </div>
  )
}

function Headline({ lines, size, u, palette }: { lines: { text: string; muted?: boolean }[]; size: number; u: U; palette: Palette }) {
  return (
    <div style={{ position: "absolute", left: u(PAD), right: u(PAD), top: u(176), display: "flex", flexDirection: "column" }}>
      {lines.map(({ text, muted }) => (
        <span
          key={text}
          style={{
            fontSize: u(size),
            fontWeight: 500,
            letterSpacing: u(-size * 0.035),
            lineHeight: 1,
            color: muted ? palette.muted : palette.fg,
          }}
        >
          {text}
        </span>
      ))}
    </div>
  )
}

function Footnote({ children, u, palette, top = 812 }: { children: ReactNode; u: U; palette: Palette; top?: number }) {
  return (
    <span style={{ position: "absolute", left: u(PAD), right: u(PAD), top: u(top), fontSize: u(19), color: palette.muted }}>
      {children}
    </span>
  )
}

/* ---------- Top language ---------- */

export function LanguageCard({ year, palette, scale = 1, insight }: Base & { insight: LanguageInsight }) {
  const u: U = (n) => n * scale
  const headline = `Mostly ${insight.top.name}`
  const size = fitSize(headline, 168)
  const topShare = insight.slices[0].share
  const sliceColor = (i: number, name: string) => (name === "Other" ? palette.levels[1] : palette.levels[4 - i])
  const BAR_TOP = 600

  return (
    <Frame year={year} palette={palette} u={u}>
      <Headline lines={[{ text: headline }]} size={size} u={u} palette={palette} />
      <span
        style={{
          position: "absolute",
          left: u(PAD),
          right: u(PAD),
          top: u(176 + size + 28),
          fontSize: u(32),
          letterSpacing: u(-0.5),
        }}
      >
        {`About ${pct(topShare)} in every 100 of my public code changes this year.`}
      </span>

      {/* One bar, split by language. */}
      <div
        style={{
          position: "absolute",
          left: u(PAD),
          top: u(BAR_TOP),
          width: u(CONTENT),
          height: u(72),
          display: "flex",
          gap: u(6),
        }}
      >
        {insight.slices.map((slice, i) => (
          <div
            key={slice.name}
            style={{ flexGrow: slice.share, flexBasis: 0, height: u(72), borderRadius: u(4), background: sliceColor(i, slice.name) }}
          />
        ))}
      </div>

      <div
        style={{
          position: "absolute",
          left: u(PAD),
          right: u(PAD),
          top: u(BAR_TOP + 72 + 28),
          display: "flex",
          gap: u(48),
          fontSize: u(22),
        }}
      >
        {insight.slices.map((slice, i) => (
          <div key={slice.name} style={{ display: "flex", alignItems: "center", gap: u(12) }}>
            <div style={{ width: u(16), height: u(16), borderRadius: u(2), background: sliceColor(i, slice.name) }} />
            <span>{slice.name}</span>
            <span style={{ ...mono, fontSize: u(18), color: palette.muted }}>{`${pct(slice.share)}%`}</span>
          </div>
        ))}
      </div>

      <Footnote u={u} palette={palette}>
        {insight.mostlyPrivate
          ? `From ${num(insight.counted)} public code changes. Most of my year (${num(insight.privateCount)} contributions) was private work, so this is the public part.`
          : `From ${num(insight.counted)} public code changes. GitHub only shows languages for public work.`}
      </Footnote>
    </Frame>
  )
}

/* ---------- Your week ---------- */

/** Monday first: how most people outside the US read a week. */
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]

export function WeekCard({ year, palette, scale = 1, insight }: Base & { insight: WeekInsight }) {
  const u: U = (n) => n * scale
  const max = Math.max(...insight.totals)
  const sum = insight.totals.reduce((a, b) => a + b, 0)
  const GAP = 24
  const barWidth = (CONTENT - GAP * 6) / 7
  const CHART_TOP = 400
  const CHART_HEIGHT = 330

  return (
    <Frame year={year} palette={palette} u={u}>
      <Headline lines={[{ text: `${WEEKDAYS[insight.top]} was my day` }]} size={120} u={u} palette={palette} />
      <span style={{ position: "absolute", left: u(PAD), right: u(PAD), top: u(176 + 120 + 24), fontSize: u(32), letterSpacing: u(-0.5) }}>
        {`${pct(insight.topShare)}% of my year happened on ${WEEKDAYS[insight.top]}s. Weekends: ${pct(insight.weekendShare)}%.`}
      </span>

      {WEEK_ORDER.map((weekday, i) => {
        const height = Math.max(6, (insight.totals[weekday] / max) * CHART_HEIGHT)
        const isTop = weekday === insight.top
        return (
          <div
            key={weekday}
            style={{
              position: "absolute",
              left: u(PAD + i * (barWidth + GAP)),
              top: u(CHART_TOP),
              width: u(barWidth),
              height: u(CHART_HEIGHT + 100),
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-start",
              justifyContent: "flex-end",
            }}
          >
            <span style={{ ...mono, fontSize: u(17), color: isTop ? palette.fg : palette.muted, marginBottom: u(10) }}>
              {`${pct(insight.totals[weekday] / sum)}%`}
            </span>
            <div
              style={{
                width: u(barWidth),
                height: u(height),
                borderRadius: u(4),
                background: isTop ? palette.levels[4] : palette.levels[2],
              }}
            />
            <span style={{ ...mono, fontSize: u(17), color: isTop ? palette.fg : palette.muted, marginTop: u(14) }}>
              {WEEKDAYS[weekday].slice(0, 3)}
            </span>
          </div>
        )
      })}
    </Frame>
  )
}

/* ---------- Break and comeback ---------- */

export function ComebackCard({ year, palette, scale = 1, insight }: Base & { insight: ComebackInsight }) {
  const u: U = (n) => n * scale
  const days = flattenDays(year.weeks)
  const thresholds = levelThresholds(year.weeks)
  const months = monthLabels(year.weeks)
  const pitch = CONTENT / days.length
  const ROW_TOP = 540
  const ROW_HEIGHT = 120
  const backAt = insight.breakStart + insight.breakDays
  const highlightEnd = backAt + (insight.shape === "streak" ? insight.streakDays : insight.windowDays)
  const second =
    insight.shape === "streak"
      ? `Then ${insight.streakDays} days in a row.`
      : `Then back on ${insight.activeAfter} of the next ${insight.windowDays}.`

  // Week index -> day index, for month labels taken from the main card's helper.
  const weekStartIndex: number[] = []
  let acc = 0
  for (const week of year.weeks) {
    weekStartIndex.push(acc)
    acc += week.days.length
  }

  // Labels meet where the break ends: "off" reads leftward, the return reads rightward.
  const turn = PAD + backAt * pitch

  return (
    <Frame year={year} palette={palette} u={u}>
      <Headline
        lines={[{ text: `${insight.breakDays} days off.`, muted: true }, { text: second }]}
        size={108}
        u={u}
        palette={palette}
      />

      {/* The whole year as one row of days: taller means busier. */}
      {days.map((day, i) => {
        const level = levelFor(day.count, thresholds)
        const inStreak = i >= backAt && i < highlightEnd
        const height = level === 0 ? 4 : 28 + level * 22
        return (
          <div
            key={day.date}
            style={{
              position: "absolute",
              left: u(PAD + i * pitch),
              top: u(ROW_TOP + ROW_HEIGHT - height),
              width: u(Math.max(1, pitch - 1)),
              height: u(height),
              borderRadius: u(1),
              background: level === 0 ? palette.levels[0] : inStreak ? palette.levels[4] : palette.levels[1],
            }}
          />
        )
      })}

      {/* Labels pinned above the break and the streak. */}
      <Marker x={turn} side="left" top={ROW_TOP - 44} text={`${insight.breakDays} days off`} color={palette.muted} u={u} />
      <Marker
        x={turn}
        side="right"
        top={ROW_TOP - 44}
        text={insight.shape === "streak" ? `${insight.streakDays} in a row` : `${insight.activeAfter} of ${insight.windowDays} days`}
        color={palette.fg}
        u={u}
      />

      {months.map(({ week, label }) => (
        <span
          key={`${week}-${label}`}
          style={{
            position: "absolute",
            left: u(PAD + weekStartIndex[week] * pitch),
            top: u(ROW_TOP + ROW_HEIGHT + 16),
            ...mono,
            fontSize: u(15),
            color: palette.muted,
          }}
        >
          {label}
        </span>
      ))}

      <Footnote u={u} palette={palette}>
        {insight.shape === "streak"
          ? `Off from ${formatDay(insight.dates.breakStart)} to ${formatDay(insight.dates.breakEnd)}. Back every day after that until ${formatDay(insight.dates.until)}.`
          : `Off from ${formatDay(insight.dates.breakStart)} to ${formatDay(insight.dates.breakEnd)}. Back on ${insight.activeAfter} days by ${formatDay(insight.dates.until)}.`}
      </Footnote>
    </Frame>
  )
}

function Marker({ x, side, top, text, color, u }: { x: number; side: "left" | "right"; top: number; text: string; color: string; u: U }) {
  const width = 260
  const GAP = 12
  // Sit beside the turning point, clamped inside the padding when it's near an edge.
  const wanted = side === "left" ? x - GAP - width : x + GAP
  const left = Math.min(Math.max(wanted, PAD), CARD_WIDTH - PAD - width)
  return (
    <span
      style={{
        position: "absolute",
        left: u(left),
        top: u(top),
        width: u(width),
        display: "flex",
        justifyContent: side === "left" ? "flex-end" : "flex-start",
        ...mono,
        fontSize: u(17),
        color,
      }}
    >
      {text}
    </span>
  )
}
