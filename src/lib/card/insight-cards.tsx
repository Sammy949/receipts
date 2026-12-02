import type { ReactNode } from "react"

import { CARD_LAYOUT, CardHeader, type Layout } from "@/lib/card/card"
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

type Base = { year: ContributionYear; palette: Palette; scale?: number; layout?: Layout }
type U = (n: number) => number

const contentOf = (L: Layout) => L.w - L.pad * 2
const mono = { fontFamily: "Geist Mono" }
const num = (n: number) => n.toLocaleString("en-US")
const pct = (share: number) => Math.round(share * 100)

/** Geist at weight 500 runs about 0.55em per character; shrink long headlines to fit one line. */
const fitSize = (text: string, max: number, L: Layout) => Math.min(max, Math.floor(contentOf(L) / (0.55 * text.length)))

function Frame({ year, palette, u, L, children }: { year: ContributionYear; palette: Palette; u: U; L: Layout; children: ReactNode }) {
  return (
    <div
      style={{
        width: u(L.w),
        height: u(L.h),
        display: "flex",
        position: "relative",
        background: palette.bg,
        color: palette.fg,
        fontFamily: "Geist",
      }}
    >
      <CardHeader year={year} palette={palette} u={u} layout={L} />
      {children}
    </div>
  )
}

function Headline({
  lines,
  size,
  u,
  palette,
  L,
}: {
  lines: { text: string; muted?: boolean }[]
  size: number
  u: U
  palette: Palette
  L: Layout
}) {
  return (
    <div style={{ position: "absolute", left: u(L.pad), right: u(L.pad), top: u(headlineTop(L)), display: "flex", flexDirection: "column" }}>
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

const headlineTop = (L: Layout) => (L.story ? 404 : 176)

function Footnote({ children, u, palette, L, top }: { children: ReactNode; u: U; palette: Palette; L: Layout; top?: number }) {
  return (
    <span
      style={{
        position: "absolute",
        left: u(L.pad),
        right: u(L.pad),
        top: u(top ?? (L.story ? 1560 : 812)),
        fontSize: u(L.story ? 28 : 19),
        lineHeight: L.story ? 1.35 : undefined,
        color: palette.muted,
      }}
    >
      {children}
    </span>
  )
}

/** The plain-language line under a headline: one line on a card, wrapping on a story. */
function Subline({ children, u, L, top }: { children: ReactNode; u: U; L: Layout; top: number }) {
  return (
    <span
      style={{
        position: "absolute",
        left: u(L.pad),
        right: u(L.pad),
        top: u(top),
        fontSize: u(L.story ? 42 : 32),
        letterSpacing: u(L.story ? -0.6 : -0.5),
        lineHeight: L.story ? 1.25 : undefined,
      }}
    >
      {children}
    </span>
  )
}

/* ---------- Top language ---------- */

export function LanguageCard({ year, palette, scale = 1, layout: L = CARD_LAYOUT, insight }: Base & { insight: LanguageInsight }) {
  const u: U = (n) => n * scale
  const story = L.story
  const headline = `Mostly ${insight.top.name}`
  const size = fitSize(headline, story ? 150 : 168, L)
  const topShare = insight.slices[0].share
  const sliceColor = (i: number, name: string) => (name === "Other" ? palette.levels[1] : palette.levels[4 - i])
  const BAR_TOP = story ? 940 : 600
  const BAR_H = story ? 120 : 72

  return (
    <Frame year={year} palette={palette} u={u} L={L}>
      <Headline lines={[{ text: headline }]} size={size} u={u} palette={palette} L={L} />
      <Subline u={u} L={L} top={headlineTop(L) + size + (story ? 36 : 28)}>
        {`About ${pct(topShare)} in every 100 of my public code changes this year.`}
      </Subline>

      {/* One bar, split by language. */}
      <div
        style={{
          position: "absolute",
          left: u(L.pad),
          top: u(BAR_TOP),
          width: u(contentOf(L)),
          height: u(BAR_H),
          display: "flex",
          gap: u(story ? 8 : 6),
        }}
      >
        {insight.slices.map((slice, i) => (
          <div
            key={slice.name}
            style={{ flexGrow: slice.share, flexBasis: 0, height: u(BAR_H), borderRadius: u(story ? 6 : 4), background: sliceColor(i, slice.name) }}
          />
        ))}
      </div>

      {/* The key: a row on a card, a list on a story. */}
      <div
        style={{
          position: "absolute",
          left: u(L.pad),
          right: u(L.pad),
          top: u(BAR_TOP + BAR_H + (story ? 56 : 28)),
          display: "flex",
          flexDirection: story ? "column" : "row",
          gap: u(story ? 28 : 48),
          fontSize: u(story ? 36 : 22),
        }}
      >
        {insight.slices.map((slice, i) => (
          <div key={slice.name} style={{ display: "flex", alignItems: "center", gap: u(story ? 20 : 12) }}>
            <div style={{ width: u(story ? 26 : 16), height: u(story ? 26 : 16), borderRadius: u(story ? 4 : 2), background: sliceColor(i, slice.name) }} />
            <span>{slice.name}</span>
            <span style={{ ...mono, fontSize: u(story ? 30 : 18), color: palette.muted }}>{`${pct(slice.share)}%`}</span>
          </div>
        ))}
      </div>

      <Footnote u={u} palette={palette} L={L}>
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

export function WeekCard({ year, palette, scale = 1, layout: L = CARD_LAYOUT, insight }: Base & { insight: WeekInsight }) {
  const u: U = (n) => n * scale
  const story = L.story
  const max = Math.max(...insight.totals)
  const sum = insight.totals.reduce((a, b) => a + b, 0)
  const GAP = story ? 20 : 24
  const barWidth = (contentOf(L) - GAP * 6) / 7
  const CHART_TOP = story ? 900 : 400
  const CHART_HEIGHT = story ? 560 : 330
  const label = story ? 26 : 17
  const day = WEEKDAYS[insight.top]
  const size = story ? 150 : 120
  // On a story the day gets a line of its own: "Wednesday / was my day".
  const lines = story ? [{ text: day }, { text: "was my day" }] : [{ text: `${day} was my day` }]

  return (
    <Frame year={year} palette={palette} u={u} L={L}>
      <Headline lines={lines} size={size} u={u} palette={palette} L={L} />
      <Subline u={u} L={L} top={headlineTop(L) + size * lines.length + (story ? 40 : 24)}>
        {`${pct(insight.topShare)}% of my year happened on ${day}s. Weekends: ${pct(insight.weekendShare)}%.`}
      </Subline>

      {WEEK_ORDER.map((weekday, i) => {
        const height = Math.max(6, (insight.totals[weekday] / max) * CHART_HEIGHT)
        const isTop = weekday === insight.top
        return (
          <div
            key={weekday}
            style={{
              position: "absolute",
              left: u(L.pad + i * (barWidth + GAP)),
              top: u(CHART_TOP),
              width: u(barWidth),
              height: u(CHART_HEIGHT + (story ? 130 : 100)),
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-start",
              justifyContent: "flex-end",
            }}
          >
            <span style={{ ...mono, fontSize: u(label), color: isTop ? palette.fg : palette.muted, marginBottom: u(story ? 14 : 10) }}>
              {`${pct(insight.totals[weekday] / sum)}%`}
            </span>
            <div
              style={{
                width: u(barWidth),
                height: u(height),
                borderRadius: u(story ? 6 : 4),
                background: isTop ? palette.levels[4] : palette.levels[2],
              }}
            />
            <span style={{ ...mono, fontSize: u(label), color: isTop ? palette.fg : palette.muted, marginTop: u(story ? 18 : 14) }}>
              {WEEKDAYS[weekday].slice(0, 3)}
            </span>
          </div>
        )
      })}
    </Frame>
  )
}

/* ---------- Stack birth year ---------- */

export function StackCard({ year, palette, scale = 1, layout: L = CARD_LAYOUT, insight }: Base & { insight: StackInsight }) {
  const u: U = (n) => n * scale
  const story = L.story
  const CONTENT = contentOf(L)
  const now = new Date().getUTCFullYear()
  // Decade-aligned axis that always reaches today and starts a little before the oldest language.
  const axisStart = Math.min(1970, Math.floor((insight.oldest.year - 4) / 10) * 10)
  const axisEnd = Math.ceil((now + 1) / 10) * 10
  const AXIS_Y = story ? 1150 : 640
  const x = (y: number) => L.pad + ((y - axisStart) / (axisEnd - axisStart)) * CONTENT
  const decades: number[] = []
  for (let d = axisStart; d <= axisEnd; d += 10) decades.push(d)

  // Labels sit in rows above the axis; a label drops to the next row when it would
  // collide with one already placed (same-year languages like Java and PHP).
  const LABEL_W = story ? 200 : 150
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
    <Frame year={year} palette={palette} u={u} L={L}>
      <Headline lines={[{ text: "My code was born" }, { text: `in ${insight.year}.` }]} size={story ? 100 : 112} u={u} palette={palette} L={L} />

      {/* Axis and decade ticks. */}
      <div style={{ position: "absolute", left: u(L.pad), top: u(AXIS_Y), width: u(CONTENT), height: u(story ? 3 : 2), background: palette.levels[1] }} />
      {decades.map((d) => (
        <span
          key={d}
          style={{
            position: "absolute",
            left: u(x(d) - 40),
            width: u(80),
            top: u(AXIS_Y + (story ? 24 : 18)),
            display: "flex",
            justifyContent: "center",
            ...mono,
            fontSize: u(story ? 22 : 15),
            color: palette.muted,
          }}
        >
          {String(d)}
        </span>
      ))}

      {/* The average: a pin through the axis, labelled with the year and the stack's age. */}
      <div style={{ position: "absolute", left: u(avgX - 1), top: u(AXIS_Y - 16), width: u(story ? 3 : 2), height: u(story ? 96 : 74), background: palette.levels[4] }} />
      <div
        style={{
          position: "absolute",
          left: u(Math.min(Math.max(avgX - (story ? 240 : 180), L.pad), L.w - L.pad - (story ? 480 : 360))),
          top: u(AXIS_Y + (story ? 80 : 56)),
          width: u(story ? 480 : 360),
          display: "flex",
          justifyContent: "center",
        }}
      >
        <span
          style={{
            display: "flex",
            alignItems: "center",
            height: u(story ? 54 : 36),
            padding: `0 ${u(story ? 22 : 16)}px ${u(2)}px`,
            borderRadius: u(story ? 27 : 18),
            background: palette.accent,
            color: palette.onAccent,
            ...mono,
            fontSize: u(story ? 30 : 20),
            whiteSpace: "nowrap",
          }}
        >
          {`${insight.year} · ${age} years old`}
        </span>
      </div>

      {/* One dot per language, sized by share. */}
      {placed.map((p) => {
        const size = (14 + Math.sqrt(p.share) * 30) * (story ? 1.4 : 1)
        const labelTop = AXIS_Y - (story ? 100 : 70) - p.row * (story ? 72 : 50)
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
                top: u(labelTop + (story ? 44 : 30)),
                width: u(1),
                height: u(AXIS_Y - labelTop - (story ? 44 : 30) - size / 2),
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
              <span style={{ fontSize: u(story ? 30 : 20) }}>{p.name}</span>
              <span style={{ ...mono, fontSize: u(story ? 22 : 15), color: palette.muted }}>{String(p.year)}</span>
            </div>
          </div>
        )
      })}

      <Footnote u={u} palette={palette} L={L}>
        {insight.oldest.name === insight.newest.name
          ? `All ${insight.oldest.name}, which first appeared in ${insight.oldest.year}. Averaged over ${num(insight.counted)} public code changes.`
          : `${insight.oldest.name} (${insight.oldest.year}) pulls it back, ${insight.newest.name} (${insight.newest.year}) pulls it forward. Each language counts by how much I used it.`}
      </Footnote>
    </Frame>
  )
}

/* ---------- Time off ---------- */

export function TimeOffCard({ year, palette, scale = 1, layout: L = CARD_LAYOUT, insight }: Base & { insight: TimeOffInsight }) {
  const u: U = (n) => n * scale
  const story = L.story
  const PAD = L.pad
  // Every day of the period, future ones included, so a calendar year spans the card.
  const days = year.weeks.flatMap((week) => week.days)
  const thresholds = levelThresholds(year.weeks)
  const months = monthLabels(year.weeks)
  const pitch = contentOf(L) / days.length
  const ROW_TOP = story ? 1060 : 540
  const ROW_HEIGHT = story ? 220 : 120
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

  const headlineSize = story ? 140 : 112
  // "199 days off / GitHub." on a story, one line on a card.
  const headlineLines = story ? [{ text: `${num(insight.daysOff)} days off` }, { text: "GitHub." }] : [{ text: `${num(insight.daysOff)} days off GitHub.` }]

  const weekStartIndex: number[] = []
  let acc = 0
  for (const week of year.weeks) {
    weekStartIndex.push(acc)
    acc += week.days.length
  }

  return (
    <Frame year={year} palette={palette} u={u} L={L}>
      <Headline lines={headlineLines} size={headlineSize} u={u} palette={palette} L={L} />
      <Subline u={u} L={L} top={headlineTop(L) + headlineSize * headlineLines.length + 28}>
        {second}
      </Subline>

      {/* The year as one row of days: taller means busier, gaps are days off. */}
      {days.map((day, i) => {
        const level = day.future ? 0 : levelFor(day.count, thresholds)
        const inReturn = i >= backAt && i < highlightEnd
        const height = story ? (level === 0 ? 6 : 44 + level * 40) : level === 0 ? 4 : 28 + level * 22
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
              top: u(ROW_TOP + (story ? 160 : 70)),
              width: u(Math.max(2, breakDays * pitch - 1)),
              height: u(story ? 20 : 14),
              borderLeft: `${u(2)}px solid ${palette.muted}`,
              borderRight: `${u(2)}px solid ${palette.muted}`,
              borderTop: `${u(2)}px solid ${palette.muted}`,
            }}
          />
          <Marker x={PAD + backAt * pitch} side="left" top={ROW_TOP - (story ? 64 : 44)} text={`${breakDays} days off`} color={palette.muted} u={u} L={L} />
          {comeback ? (
            <Marker
              x={PAD + backAt * pitch}
              side="right"
              top={ROW_TOP - (story ? 64 : 44)}
              text={comeback.shape === "streak" ? `${comeback.streakDays} in a row` : `${comeback.activeAfter} of ${comeback.windowDays} days`}
              color={palette.fg}
              u={u}
              L={L}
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
            top: u(ROW_TOP + ROW_HEIGHT + (story ? 22 : 16)),
            ...mono,
            fontSize: u(story ? 22 : 15),
            color: palette.muted,
          }}
        >
          {label}
        </span>
      ))}

      <Footnote u={u} palette={palette} L={L}>
        {`${num(insight.weekendDaysOff)} of them were weekends. Out of ${num(insight.daysSoFar)} days ${isYear(year.period) ? `so far in ${year.period}` : "in the last year"}.`}
      </Footnote>
    </Frame>
  )
}

function Marker({
  x,
  side,
  top,
  text,
  color,
  u,
  L,
}: {
  x: number
  side: "left" | "right"
  top: number
  text: string
  color: string
  u: U
  L: Layout
}) {
  const width = L.story ? 340 : 260
  const GAP = L.story ? 30 : 12
  // Sit beside the turning point, clamped inside the padding when it's near an edge.
  const wanted = side === "left" ? x - GAP - width : x + GAP
  const left = Math.min(Math.max(wanted, L.pad), L.w - L.pad - width)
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
        fontSize: u(L.story ? 26 : 17),
        color,
      }}
    >
      {text}
    </span>
  )
}
