import { encode } from "uqr"

import { MARK_HEIGHT, MARK_WIDTH, markRects } from "@/components/brand/mark"
import {
  languageInsight,
  stackInsight,
  timeOffInsight,
} from "@/lib/contributions/insights"
import { LANGUAGE_YEARS } from "@/lib/contributions/language-years"
import { isYear } from "@/lib/contributions/period"
import { computeStats, flattenDays, formatDay, formatFullDate } from "@/lib/contributions/stats"
import type { ContributionYear } from "@/lib/contributions/types"
import { buildPalette, readableOn, type Palette } from "@/lib/palette"

/*
 * The finale: the year printed as a till receipt. Paper is paper in both themes
 * (warm white, near-black ink); the user's accent shows up only where a shop would
 * use a second colour: the year pill and the stamp. Written for Satori.
 */

export const STORY_WIDTH = 1080
export const STORY_HEIGHT = 1920

const PAPER = "#f4f1e8"
const INK = "#1c1b17"
const FAINT = "#76736a"
const mono = { fontFamily: "Geist Mono" }
const num = (n: number) => n.toLocaleString("en-US")

type Row = { label: string; value: string }

/** Characters that fit on one printed line of Geist Mono at `size` px. */
const ROW_COLUMNS = (width: number, size: number) => Math.floor(width / (size * 0.6))

/** Line items, most important first. Rows with nothing to say are left off. */
export function receiptRows(year: ContributionYear): Row[] {
  const stats = computeStats(year.weeks)
  const language = languageInsight(year)
  const stack = stackInsight(year, LANGUAGE_YEARS)
  const off = timeOffInsight(year.weeks)
  const { work } = year
  const rows: (Row | false)[] = [
    { label: "Days active", value: num(stats.activeDays) },
    stats.longestStreak > 1 && { label: "Longest run", value: `${stats.longestStreak} days` },
    !!stats.bestDay && { label: "Best day", value: `${formatDay(stats.bestDay.date)} · ${num(stats.bestDay.count)}` },
    work.publicCommits > 0 && { label: "Commits (public)", value: num(work.publicCommits) },
    work.pullRequests > 0 && { label: "Pull requests", value: num(work.pullRequests) },
    work.reviews > 0 && { label: "Code reviews", value: num(work.reviews) },
    work.issues > 0 && { label: "Issues", value: num(work.issues) },
    work.privateCount > 0 && { label: "Private work", value: num(work.privateCount) },
    !!off && { label: "Days off GitHub", value: num(off.daysOff) },
    !!language && { label: "Top language", value: language.top.name },
    !!stack && { label: "Stack born", value: String(stack.year) },
  ]
  return rows.filter((row): row is Row => !!row)
}

const seasonLabel = (period: string) => (isYear(period) ? period : "12 months")

/** "Your (2026) Receipt", stacked, with the year in an accent pill. */
function Title({ period, palette, size }: { period: string; palette: Palette; size: number }) {
  const line = { fontSize: size, fontWeight: 500, letterSpacing: -size * 0.04, lineHeight: 1 }
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: size * 0.12 }}>
      <span style={line}>Your</span>
      <span
        style={{
          ...line,
          display: "flex",
          alignItems: "center",
          height: size * 1.06,
          // A little extra bottom padding lifts Geist's digits to the optical centre.
          padding: `0 ${size * 0.34}px ${size * 0.06}px`,
          borderRadius: size,
          background: palette.accent,
          color: palette.onAccent,
          fontSize: isYear(period) ? size : size * 0.62,
        }}
      >
        {seasonLabel(period)}
      </span>
      <span style={line}>Receipt</span>
    </div>
  )
}

function Dashes({ k, double = false }: { k: number; double?: boolean }) {
  const line = { width: "100%", height: 0, borderTop: `${2 * k}px dashed ${FAINT}` }
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 * k, margin: `${14 * k}px 0` }}>
      <div style={line} />
      {double ? <div style={line} /> : null}
    </div>
  )
}

/** The weeks of the year as a barcode: busier weeks print thicker bars. */
function Barcode({ year, k, width }: { year: ContributionYear; k: number; width: number }) {
  const weeks = year.weeks.map((w) => w.days.filter((d) => !d.future).reduce((s, d) => s + d.count, 0))
  const max = Math.max(1, ...weeks)
  const units = weeks.map((total) => (total === 0 ? 1 : 1 + Math.ceil((total / max) * 3)))
  // Each week is a bar plus a one-unit gap; scale units so the code fills the width.
  const unit = width / units.reduce((s, n) => s + n + 1, 0)
  return (
    <div style={{ display: "flex", alignItems: "flex-end", height: 58 * k, width }}>
      {units.map((n, i) => (
        <div
          key={i}
          style={{ width: n * unit, height: 58 * k, marginRight: unit, background: weeks[i] === 0 ? FAINT : INK }}
        />
      ))}
    </div>
  )
}

/**
 * A real QR code to the person's page, so a shared screenshot or a printout scans back
 * to the full set. Drawn as one path (a rect per module made Satori slow).
 */
function Qr({ value, size }: { value: string; size: number }) {
  const { data } = encode(value, { ecc: "M", border: 0 })
  let d = ""
  data.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      if (!row[x]) {
        x++
        continue
      }
      const start = x
      while (x < row.length && row[x]) x++
      d += `M${start} ${y}h${x - start}v1h${start - x}z`
    }
  })
  return (
    <svg width={size} height={size} viewBox={`0 0 ${data.length} ${data.length}`} style={{ display: "flex" }}>
      <path d={d} fill={INK} />
    </svg>
  )
}

function Teeth({ width, k, flip = false }: { width: number; k: number; flip?: boolean }) {
  const tooth = 18 * k
  const count = Math.ceil(width / tooth)
  const h = 9 * k
  let d = flip ? `M0 ${h} ` : "M0 0 "
  for (let i = 0; i < count; i++) {
    const x = i * tooth
    d += flip ? `L${x + tooth / 2} 0 L${x + tooth} ${h} ` : `L${x + tooth / 2} ${h} L${x + tooth} 0 `
  }
  d += flip ? `L${width} ${h} Z` : `L${width} 0 Z`
  return (
    <svg width={width} height={h} viewBox={`0 0 ${width} ${h}`} style={{ display: "flex" }}>
      <path d={d} fill={PAPER} />
    </svg>
  )
}

type PaperProps = {
  year: ContributionYear
  palette: Palette
  rows: Row[]
  /** Paper width in output pixels; everything inside scales with it. */
  width: number
  site: string
  tornTop: boolean
}

function Paper({ year, palette, rows, width, site, tornTop }: PaperProps) {
  const k = width / 540
  const days = flattenDays(year.weeks)
  const printed = formatFullDate(new Date().toISOString().slice(0, 10)).toUpperCase()
  const range = days.length ? `${formatFullDate(days[0].date)} → ${formatFullDate(days.at(-1)!.date)}`.toUpperCase() : ""
  const stamp = readableOn(palette.levels[4], PAPER, 3.2)
  const PADX = 38 * k
  const inner = width - PADX * 2
  const text = (size: number) => ({ ...mono, fontSize: size * k, color: INK })

  return (
    <div style={{ display: "flex", flexDirection: "column", width }}>
      {tornTop ? <Teeth width={width} k={k} flip /> : null}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          position: "relative",
          width,
          padding: `${(tornTop ? 30 : 46) * k}px ${PADX}px ${26 * k}px`,
          background: PAPER,
          color: INK,
        }}
      >
        {/* Shop header. */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 * k }}>
          <svg width={(30 * k * MARK_WIDTH) / MARK_HEIGHT} height={30 * k} viewBox={`0 0 ${MARK_WIDTH} ${MARK_HEIGHT}`}>
            {markRects(INK).map(({ key, ...rect }) => (
              <rect key={key} {...rect} />
            ))}
          </svg>
          <span style={{ ...text(26), fontWeight: 400, letterSpacing: 8 * k }}>RECEIPTS</span>
          <span style={{ ...text(14), color: FAINT, letterSpacing: 1.5 * k }}>
            {`GITHUB YEAR · ${isYear(year.period) ? year.period : "LAST 12 MONTHS"} · PRINTED ${printed}`}
          </span>
        </div>

        <Dashes k={k} />
        <div style={{ display: "flex", justifyContent: "space-between", ...text(16) }}>
          <span>CUSTOMER</span>
          <span>{`@${year.profile.login}`.toUpperCase()}</span>
        </div>
        <Dashes k={k} />

        {/* Line items with dotted leaders. */}
        <div style={{ display: "flex", flexDirection: "column", gap: 9 * k }}>
          {rows.map((row) => {
            const label = row.label.toUpperCase()
            const value = row.value.toUpperCase()
            // A till prints in fixed columns: the leader is whatever the line has left.
            // Counting dots (Geist Mono advances 0.6em) instead of clipping a long run
            // keeps the render fast; clipped text cost seconds per card.
            const dots = Math.max(2, ROW_COLUMNS(inner, 17 * k) - label.length - value.length - 2)
            return (
              <div key={row.label} style={{ display: "flex", justifyContent: "space-between", whiteSpace: "pre", ...text(17) }}>
                <span>{label}</span>
                <span style={{ color: FAINT }}>{` ${".".repeat(dots)} `}</span>
                <span>{value}</span>
              </div>
            )
          })}
        </div>

        <Dashes k={k} double />
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", position: "relative" }}>
          {/* The stamp: the one place the accent touches the paper. Centred in the gap
              between the TOTAL label and the number, tilted like it was pressed by hand. */}
          <div
            style={{
              position: "absolute",
              left: inner / 2 - 84 * k,
              top: -22 * k,
              display: "flex",
              padding: `${4 * k}px ${12 * k}px`,
              border: `${3.5 * k}px solid ${stamp}`,
              borderRadius: 7 * k,
              color: stamp,
              ...mono,
              fontSize: 21 * k,
              letterSpacing: 4 * k,
              transform: "rotate(-9deg)",
              opacity: 0.88,
            }}
          >
            SHIPPED
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 2 * k }}>
            <span style={{ ...text(24), letterSpacing: 2 * k }}>TOTAL</span>
            <span style={{ ...text(13), color: FAINT }}>CONTRIBUTIONS</span>
          </div>
          <span style={{ ...text(num(year.total).length > 5 ? 36 : 44), letterSpacing: -1 * k, lineHeight: 1 }}>
            {num(year.total)}
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 24 * k, gap: 8 * k }}>
          <Barcode year={year} k={k} width={inner} />
          <span style={{ ...text(12), color: FAINT, letterSpacing: 1 * k }}>{range}</span>
        </div>
        <Dashes k={k} />
        <div style={{ display: "flex", alignItems: "center", gap: 22 * k }}>
          <Qr value={`https://${site}/${year.profile.login}`} size={104 * k} />
          <div style={{ display: "flex", flexDirection: "column", gap: 6 * k }}>
            <span style={{ ...text(17), letterSpacing: 3 * k }}>THANK YOU FOR SHIPPING</span>
            <span style={{ ...text(13), color: FAINT, letterSpacing: 1 * k }}>SCAN FOR THE WHOLE YEAR</span>
            <span style={{ ...text(13), color: FAINT }}>{`${site}/${year.profile.login}`.toUpperCase()}</span>
          </div>
        </div>
      </div>
      <Teeth width={width} k={k} />
    </div>
  )
}

/**
 * The paper's shadow: a flat dark sheet offset behind it. A blurred box-shadow looks
 * softer but made Satori re-render the whole receipt for the blur (tens of seconds
 * at 2x), so the lift is drawn as a crisp edge instead.
 */
function Lift({ u, palette }: { u: (n: number) => number; palette: Palette }) {
  const light = palette.bg === buildPalette(palette.accent, "light").bg
  return (
    <div
      style={{
        position: "absolute",
        left: u(10),
        top: u(16),
        right: u(-10),
        bottom: u(-6),
        background: light ? "rgba(0,0,0,0.10)" : "rgba(0,0,0,0.32)",
        borderRadius: u(4),
      }}
    />
  )
}

type ReceiptProps = { year: ContributionYear; palette: Palette; scale?: number; site: string }

/**
 * 1600x900: title on the left, paper feeding out of the top edge on the right.
 * No overflow: hidden on the root, although the paper runs off the edge: the canvas
 * crops it anyway, and Satori applied that clip to every element inside, which took a
 * 2x render from 0.2s to 36s.
 */
export function ReceiptCard({ year, palette, scale = 1, site }: ReceiptProps) {
  const u = (n: number) => n * scale
  const rows = receiptRows(year).slice(0, 11)
  const displayName = year.profile.name?.trim() || year.profile.login
  return (
    <div
      style={{
        width: u(1600),
        height: u(900),
        display: "flex",
        position: "relative",
        background: palette.bg,
        color: palette.fg,
        fontFamily: "Geist",
      }}
    >
      <div style={{ position: "absolute", left: u(96), top: u(150), display: "flex" }}>
        <Title period={year.period} palette={palette} size={u(148)} />
      </div>
      <div style={{ position: "absolute", left: u(96), bottom: u(84), display: "flex", flexDirection: "column", gap: u(14) }}>
        <div style={{ display: "flex", alignItems: "center", gap: u(14) }}>
          {year.profile.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- Satori renders plain img only
            <img src={year.profile.avatarUrl} width={u(44)} height={u(44)} style={{ borderRadius: u(22) }} alt="" />
          ) : null}
          <span style={{ fontSize: u(26), fontWeight: 500 }}>{displayName}</span>
          <span style={{ ...mono, fontSize: u(18), color: palette.muted }}>{`@${year.profile.login}`}</span>
        </div>
        <span style={{ fontSize: u(22), color: palette.muted }}>
          {`My ${isYear(year.period) ? year.period : "last twelve months"} on GitHub, itemised.`}
        </span>
      </div>
      <div
        style={{
          position: "absolute",
          right: u(110),
          top: u(-6),
          display: "flex",
          transform: "rotate(-2deg)",
        }}
      >
        <Lift u={u} palette={palette} />
        <Paper year={year} palette={palette} rows={rows} width={u(500)} site={site} tornTop={false} />
      </div>
    </div>
  )
}

/** 1080x1920 for Stories: title on top, the whole receipt below with both torn edges. */
export function ReceiptStory({ year, palette, scale = 1, site }: ReceiptProps) {
  const u = (n: number) => n * scale
  const rows = receiptRows(year)
  return (
    <div
      style={{
        width: u(STORY_WIDTH),
        height: u(STORY_HEIGHT),
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        background: palette.bg,
        color: palette.fg,
        fontFamily: "Geist",
      }}
    >
      <div style={{ display: "flex", width: u(STORY_WIDTH - 192), marginTop: u(104) }}>
        <Title period={year.period} palette={palette} size={u(124)} />
      </div>
      <div
        style={{
          display: "flex",
          marginTop: u(48),
          transform: "rotate(-1.5deg)",
          position: "relative",
        }}
      >
        <Lift u={u} palette={palette} />
        <Paper year={year} palette={palette} rows={rows} width={u(720)} site={site} tornTop />
      </div>
    </div>
  )
}

export const PAPER_WIDTH = 800
export const PAPER_HEIGHT = 1400

/**
 * Just the paper on a transparent canvas, for placing on a page (the landing hero).
 * Fixed canvas, paper anchored to the top; the space below it stays transparent.
 */
export function ReceiptPaper({ year, palette, scale = 1, site }: ReceiptProps) {
  const u = (n: number) => n * scale
  return (
    <div style={{ width: u(PAPER_WIDTH), height: u(PAPER_HEIGHT), display: "flex", justifyContent: "center", paddingTop: u(20) }}>
      <Paper year={year} palette={palette} rows={receiptRows(year)} width={u(760)} site={site} tornTop />
    </div>
  )
}
