import type { ReactNode } from "react"

import { CARD_HEIGHT, CARD_WIDTH, CardHeader, PAD } from "@/lib/card/card"
import {
  WEEKDAYS,
  type LanguageInsight,
  type StackInsight,
  type TimeOffInsight,
  type WeekInsight,
} from "@/lib/contributions/insights"
import { isYear } from "@/lib/contributions/period"
import { formatDay, levelFor, levelThresholds, monthLabels } from "@/lib/contributions/stats"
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
        background: palette.canvas ?? palette.bg,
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

/* ---------- Stack birth year ---------- */

export function StackCard({ year, palette, scale = 1, insight }: Base & { insight: StackInsight }) {
  const u: U = (n) => n * scale
  const now = new Date().getUTCFullYear()
  // Decade-aligned axis that always reaches today and starts a little before the oldest language.
  const axisStart = Math.min(1970, Math.floor((insight.oldest.year - 4) / 10) * 10)
  const axisEnd = Math.ceil((now + 1) / 10) * 10
  const AXIS_Y = 640
  const x = (y: number) => PAD + ((y - axisStart) / (axisEnd - axisStart)) * CONTENT
  const decades: number[] = []
  for (let d = axisStart; d <= axisEnd; d += 10) decades.push(d)

  // Labels sit in rows above the axis; a label drops to the next row when it would
  // collide with one already placed (same-year languages like Java and PHP).
  const LABEL_W = 150
  const rows: number[][] = [[], [], []]
  const placed = [...insight.points]
    .sort((a, b) => b.share - a.share)
    .map((point) => {
      const cx = x(point.year)
      const row = rows.findIndex((r) => r.every((other) => Math.abs(other - cx) > LABEL_W))
      if (row === -1) return null
      rows[row].push(cx)
      return { ...point, cx, row }
    })
    .filter((p): p is NonNullable<typeof p> => p !== null)

  const age = now - insight.year
  const avgX = x(insight.year)

  return (
    <Frame year={year} palette={palette} u={u}>
      <Headline lines={[{ text: "My code was born" }, { text: `in ${insight.year}.` }]} size={112} u={u} palette={palette} />

      {/* Axis and decade ticks. */}
      <div style={{ position: "absolute", left: u(PAD), top: u(AXIS_Y), width: u(CONTENT), height: u(2), background: palette.levels[1] }} />
      {decades.map((d) => (
        <span
          key={d}
          style={{
            position: "absolute",
            left: u(x(d) - 40),
            width: u(80),
            top: u(AXIS_Y + 18),
            display: "flex",
            justifyContent: "center",
            ...mono,
            fontSize: u(15),
            color: palette.muted,
          }}
        >
          {String(d)}
        </span>
      ))}

      {/* The average: a pin through the axis, labelled with the year and the stack's age. */}
      <div style={{ position: "absolute", left: u(avgX - 1), top: u(AXIS_Y - 16), width: u(2), height: u(74), background: palette.levels[4] }} />
      <div
        style={{
          position: "absolute",
          left: u(Math.min(Math.max(avgX - 180, PAD), CARD_WIDTH - PAD - 360)),
          top: u(AXIS_Y + 56),
          width: u(360),
          display: "flex",
          justifyContent: "center",
        }}
      >
        <span
          style={{
            display: "flex",
            alignItems: "center",
            height: u(36),
            padding: `0 ${u(16)}px ${u(2)}px`,
            borderRadius: u(18),
            background: palette.accent,
            color: palette.onAccent,
            ...mono,
            fontSize: u(20),
            whiteSpace: "nowrap",
          }}
        >
          {`${insight.year} · ${age} years old`}
        </span>
      </div>

      {/* One dot per language, sized by share. */}
      {placed.map((p) => {
        const size = 14 + Math.sqrt(p.share) * 30
        const labelTop = AXIS_Y - 70 - p.row * 50
        return (
          <div key={p.name} style={{ display: "flex" }}>
            <div
              style={{
                position: "absolute",
                left: u(p.cx - size / 2),
                top: u(AXIS_Y + 1 - size / 2),
                width: u(size),
                height: u(size),
                borderRadius: u(size),
                background: palette.levels[3],
                border: `${u(3)}px solid ${palette.bg}`,
              }}
            />
            <div
              style={{
                position: "absolute",
                left: u(p.cx),
                top: u(labelTop + 30),
                width: u(1),
                height: u(AXIS_Y - labelTop - 30 - size / 2),
                background: palette.levels[1],
              }}
            />
            <div
              style={{
                position: "absolute",
                left: u(p.cx - LABEL_W / 2),
                top: u(labelTop),
                width: u(LABEL_W),
                display: "flex",
                justifyContent: "center",
                alignItems: "baseline",
                gap: u(8),
              }}
            >
              <span style={{ fontSize: u(20) }}>{p.name}</span>
              <span style={{ ...mono, fontSize: u(15), color: palette.muted }}>{String(p.year)}</span>
            </div>
          </div>
        )
      })}

      <Footnote u={u} palette={palette}>
        {insight.oldest.name === insight.newest.name
          ? `All ${insight.oldest.name}, which first appeared in ${insight.oldest.year}. Averaged over ${num(insight.counted)} public code changes.`
          : `${insight.oldest.name} (${insight.oldest.year}) pulls it back, ${insight.newest.name} (${insight.newest.year}) pulls it forward. Each language counts by how much I used it.`}
      </Footnote>
    </Frame>
  )
}

/* ---------- Time off ---------- */

export function TimeOffCard({ year, palette, scale = 1, insight }: Base & { insight: TimeOffInsight }) {
  const u: U = (n) => n * scale
  // Every day of the period, future ones included, so a calendar year spans the card.
  const days = year.weeks.flatMap((week) => week.days)
  const thresholds = levelThresholds(year.weeks)
  const months = monthLabels(year.weeks)
  const pitch = CONTENT / days.length
  const ROW_TOP = 540
  const ROW_HEIGHT = 120
  const indexOf = (date: string) => days.findIndex((d) => d.date === date)

  const { comeback, longestBreak } = insight
  const breakFrom = comeback ? indexOf(comeback.dates.breakStart) : longestBreak ? indexOf(longestBreak.from) : -1
  const breakDays = comeback?.breakDays ?? longestBreak?.days ?? 0
  const backAt = breakFrom + breakDays
  const highlightEnd = comeback ? backAt + (comeback.shape === "streak" ? comeback.streakDays : comeback.windowDays) : -1

  const second = comeback
    ? comeback.shape === "streak"
      ? `Longest break: ${comeback.breakDays} days. Then ${comeback.streakDays} in a row.`
      : `Longest break: ${comeback.breakDays} days. Then back on ${comeback.activeAfter} of the next ${comeback.windowDays}.`
    : longestBreak
      ? `Longest break: ${longestBreak.days} days, ${formatDay(longestBreak.from)} to ${formatDay(longestBreak.to)}.`
      : "Never more than six days away."

  const weekStartIndex: number[] = []
  let acc = 0
  for (const week of year.weeks) {
    weekStartIndex.push(acc)
    acc += week.days.length
  }

  return (
    <Frame year={year} palette={palette} u={u}>
      <Headline lines={[{ text: `${num(insight.daysOff)} days off GitHub.` }]} size={112} u={u} palette={palette} />
      <span style={{ position: "absolute", left: u(PAD), right: u(PAD), top: u(176 + 112 + 28), fontSize: u(32), letterSpacing: u(-0.5) }}>
        {second}
      </span>

      {/* The year as one row of days: taller means busier, gaps are days off. */}
      {days.map((day, i) => {
        const level = day.future ? 0 : levelFor(day.count, thresholds)
        const inReturn = i >= backAt && i < highlightEnd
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
              background: level === 0 ? palette.levels[0] : inReturn ? palette.levels[4] : palette.levels[1],
              opacity: day.future ? 0.35 : 1,
            }}
          />
        )
      })}

      {breakFrom >= 0 ? (
        <>
          {/* A bracket over the longest break. */}
          <div
            style={{
              position: "absolute",
              left: u(PAD + breakFrom * pitch),
              top: u(ROW_TOP + 70),
              width: u(Math.max(2, breakDays * pitch - 1)),
              height: u(14),
              borderLeft: `${u(2)}px solid ${palette.muted}`,
              borderRight: `${u(2)}px solid ${palette.muted}`,
              borderTop: `${u(2)}px solid ${palette.muted}`,
            }}
          />
          <Marker x={PAD + backAt * pitch} side="left" top={ROW_TOP - 44} text={`${breakDays} days off`} color={palette.muted} u={u} />
          {comeback ? (
            <Marker
              x={PAD + backAt * pitch}
              side="right"
              top={ROW_TOP - 44}
              text={comeback.shape === "streak" ? `${comeback.streakDays} in a row` : `${comeback.activeAfter} of ${comeback.windowDays} days`}
              color={palette.fg}
              u={u}
            />
          ) : null}
        </>
      ) : null}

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
        {`${num(insight.weekendDaysOff)} of them were weekends. Out of ${num(insight.daysSoFar)} days ${isYear(year.period) ? `so far in ${year.period}` : "in the last year"}.`}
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
