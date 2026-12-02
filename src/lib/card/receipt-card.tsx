import { encode } from "uqr"

import { MARK_HEIGHT, MARK_WIDTH, markRects } from "@/components/brand/mark"
import {
  languageInsight,
  timeOffInsight,
} from "@/lib/contributions/insights"
import { isYear } from "@/lib/contributions/period"
import { computeStats, flattenDays, formatDay, formatFullDate } from "@/lib/contributions/stats"
import type { ContributionYear } from "@/lib/contributions/types"
import { EarnedSticker } from "@/lib/card/stickers"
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
  ]
  return rows.filter((row): row is Row => !!row)
}

const seasonLabel = (period: string) => (isYear(period) ? period : "12 months")

/** "My (2026) Receipt", stacked, with the year in an accent pill: the image is the owner's, so it speaks as them. */
function Title({ period, palette, size }: { period: string; palette: Palette; size: number }) {
  const line = { fontSize: size, fontWeight: 500, letterSpacing: -size * 0.04, lineHeight: 1 }
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: size * 0.12 }}>
      <span style={line}>My</span>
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
        background: palette.canvas ?? palette.bg,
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

/**
 * 1080x1920 for Stories, laid out the way story screens are read: a thin top bar (mark,
 * edition), a mono eyebrow and a big headline, then the receipt as the one picture, with
 * the person's avatar slapped on as a photo sticker and their earned sticker hanging off
 * the edge, and quiet mono meta underneath. Everything sits between 250px and 1670px,
 * clear of the Stories app's own bars.
 */
export function ReceiptStory({ year, palette, scale = 1, site }: ReceiptProps) {
  const u = (n: number) => n * scale
  const rows = receiptRows(year)
  const season = isYear(year.period) ? year.period : "12 months"
  const PAD = 80

  return (
    <div
      style={{
        width: u(STORY_WIDTH),
        height: u(STORY_HEIGHT),
        display: "flex",
        position: "relative",
        background: palette.canvas ?? palette.bg,
        color: palette.fg,
        fontFamily: "Geist",
      }}
    >
      {/* Top bar: the mark and name on the left, the edition on the right. */}
      <div style={{ position: "absolute", left: u(PAD), right: u(PAD), top: u(250), display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: u(14) }}>
          <svg width={u((30 * MARK_WIDTH) / MARK_HEIGHT)} height={u(30)} viewBox={`0 0 ${MARK_WIDTH} ${MARK_HEIGHT}`}>
            {markRects(palette.accent).map(({ key, ...rect }) => (
              <rect key={key} {...rect} />
            ))}
          </svg>
          <span style={{ ...mono, fontSize: u(26), letterSpacing: u(3), color: palette.fg }}>RECEIPTS</span>
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            height: u(46),
            padding: `0 ${u(20)}px ${u(2)}px`,
            borderRadius: u(23),
            border: `${u(2)}px solid ${palette.fg}`,
            ...mono,
            fontSize: u(20),
            letterSpacing: u(1.5),
            color: palette.fg,
          }}
        >
          {`${season} EDITION`.toUpperCase()}
        </div>
      </div>

      {/* Eyebrow and headline. */}
      <div style={{ position: "absolute", left: u(PAD), top: u(352), display: "flex", flexDirection: "column", gap: u(18) }}>
        <span style={{ ...mono, fontSize: u(22), letterSpacing: u(3), color: palette.accent }}>GITHUB YEAR · ITEMISED</span>
        <div style={{ display: "flex", alignItems: "center", gap: u(22) }}>
          <span style={{ fontSize: u(104), fontWeight: 500, letterSpacing: u(-4), lineHeight: 1 }}>My</span>
          <span
            style={{
              display: "flex",
              alignItems: "center",
              height: u(110),
              padding: `0 ${u(34)}px ${u(6)}px`,
              borderRadius: u(104),
              background: palette.accent,
              color: palette.onAccent,
              fontSize: isYear(year.period) ? u(104) : u(64),
              fontWeight: 500,
              letterSpacing: u(-4),
            }}
          >
            {season}
          </span>
        </div>
        <span style={{ fontSize: u(104), fontWeight: 500, letterSpacing: u(-4), lineHeight: 1 }}>receipt.</span>
      </div>

      {/* The receipt, the one picture on this screen. */}
      <div style={{ position: "absolute", left: u(250), top: u(690), display: "flex", transform: "rotate(-2deg)" }}>
        <Lift u={u} palette={palette} />
        <Paper year={year} palette={palette} rows={rows} width={u(560)} site={site} tornTop />
      </div>

      {/* The avatar as a photo sticker, slapped on the receipt's corner. */}
      {year.profile.avatarUrl ? (
        <div
          style={{
            position: "absolute",
            left: u(140),
            top: u(640),
            display: "flex",
            padding: u(9),
            borderRadius: u(30),
            background: "#ffffff",
            boxShadow: `0 ${u(4)}px 0 rgba(0,0,0,0.35), 0 ${u(14)}px ${u(18)}px rgba(0,0,0,0.3)`,
            transform: "rotate(-8deg)",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- Satori renders plain img only */}
          <img src={year.profile.avatarUrl} width={u(150)} height={u(150)} style={{ borderRadius: u(22) }} alt="" />
        </div>
      ) : null}

      {/* Their earned sticker, hanging off the right edge. */}
      <div style={{ position: "absolute", left: u(850), top: u(1180), display: "flex", transform: "rotate(9deg)" }}>
        <EarnedSticker kind="receipt" year={year} palette={palette} size={250} u={u} />
      </div>

      {/* Quiet meta at the foot of the safe zone. */}
      <div style={{ position: "absolute", left: u(PAD), right: u(PAD), top: u(1634), display: "flex", justifyContent: "space-between", ...mono, fontSize: u(22), letterSpacing: u(1.5), color: palette.muted }}>
        <span>{`@${year.profile.login}`.toUpperCase()}</span>
        <span>{site.toUpperCase()}</span>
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

/* ---------- Split the bill ---------- */

/** A row of the split: a label and each person's value; `a`/`b` mark who came out ahead. */
type SplitRow = { label: string; a: string; b: string; winner?: "a" | "b" }

const short = (login: string) => (login.length > 11 ? `${login.slice(0, 10)}…` : login)

function splitRows(a: ContributionYear, b: ContributionYear): SplitRow[] {
  const sa = computeStats(a.weeks)
  const sb = computeStats(b.weeks)
  const oa = timeOffInsight(a.weeks)
  const ob = timeOffInsight(b.weeks)
  const la = languageInsight(a)
  const lb = languageInsight(b)
  const row = (label: string, x: number, y: number, unit = ""): SplitRow => ({
    label,
    a: `${num(x)}${unit}`,
    b: `${num(y)}${unit}`,
    winner: x === y ? undefined : x > y ? "a" : "b",
  })
  return [
    row("Days active", sa.activeDays, sb.activeDays),
    row("Longest run", sa.longestStreak, sb.longestStreak, "d"),
    row("Best day", sa.bestDay?.count ?? 0, sb.bestDay?.count ?? 0),
    row("Pull requests", a.work.pullRequests, b.work.pullRequests),
    row("Code reviews", a.work.reviews, b.work.reviews),
    // No winner for days off: more isn't "ahead", it's just a different year.
    { label: "Days off GitHub", a: num(oa?.daysOff ?? 0), b: num(ob?.daysOff ?? 0) },
    { label: "Top language", a: la?.top.name ?? "-", b: lb?.top.name ?? "-" },
  ]
}

/**
 * Two people's years on one receipt, item by item: who showed up more, ran longer,
 * reviewed more. The stamp says who picks up the bill (more contributions); a tie
 * splits it. 1600x900, same parts as the receipt card.
 */
export function SplitCard({
  a,
  b,
  palette,
  scale = 1,
  site,
}: {
  a: ContributionYear
  b: ContributionYear
  palette: Palette
  scale?: number
  site: string
}) {
  const u = (n: number) => n * scale
  const width = u(660)
  const k = width / 540
  const PADX = 34 * k
  const inner = width - PADX * 2
  const COL = 118 * k
  const text = (size: number) => ({ ...mono, fontSize: size * k, color: INK })
  const rows = splitRows(a, b)
  const stamp = readableOn(palette.levels[4], PAPER, 3.2)
  const loginA = a.profile.login
  const loginB = b.profile.login
  const payer = a.total === b.total ? null : a.total > b.total ? loginA : loginB
  const season = isYear(a.period) ? a.period : "12 months"

  return (
    <div
      style={{
        width: u(1600),
        height: u(900),
        display: "flex",
        position: "relative",
        background: palette.canvas ?? palette.bg,
        color: palette.fg,
        fontFamily: "Geist",
      }}
    >
      <div style={{ position: "absolute", left: u(96), top: u(150), display: "flex", flexDirection: "column", gap: u(18) }}>
        <span style={{ fontSize: u(148), fontWeight: 500, letterSpacing: u(-6), lineHeight: 1 }}>Split</span>
        <span
          style={{
            display: "flex",
            alignItems: "center",
            height: u(158),
            padding: `0 ${u(50)}px ${u(9)}px`,
            borderRadius: u(148),
            background: palette.accent,
            color: palette.onAccent,
            fontSize: u(148),
            fontWeight: 500,
            letterSpacing: u(-6),
          }}
        >
          the bill
        </span>
      </div>
      <div style={{ position: "absolute", left: u(96), bottom: u(84), display: "flex", flexDirection: "column", gap: u(10) }}>
        <span style={{ ...mono, fontSize: u(22), color: palette.fg }}>{`@${loginA} × @${loginB}`}</span>
        <span style={{ fontSize: u(22), color: palette.muted }}>{`Our ${season} on GitHub, itemised side by side.`}</span>
      </div>

      <div style={{ position: "absolute", right: u(100), top: u(-6), display: "flex", transform: "rotate(-1.5deg)" }}>
        <Lift u={u} palette={palette} />
        <div style={{ display: "flex", flexDirection: "column", width }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              position: "relative",
              width,
              padding: `${44 * k}px ${PADX}px ${26 * k}px`,
              background: PAPER,
              color: INK,
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 * k }}>
              <span style={{ ...text(24), letterSpacing: 7 * k }}>RECEIPTS</span>
              <span style={{ ...text(13), color: FAINT, letterSpacing: 1.5 * k }}>{`SPLIT THE BILL · ${season.toUpperCase()}`}</span>
            </div>
            <Dashes k={k} />
            <div style={{ display: "flex", ...text(15) }}>
              <span style={{ flex: 1 }}>ITEM</span>
              <span style={{ width: COL, display: "flex", justifyContent: "flex-end" }}>{`@${short(loginA)}`.toUpperCase()}</span>
              <span style={{ width: COL, display: "flex", justifyContent: "flex-end" }}>{`@${short(loginB)}`.toUpperCase()}</span>
            </div>
            <Dashes k={k} />
            <div style={{ display: "flex", flexDirection: "column", gap: 9 * k }}>
              {rows.map((row) => {
                const label = row.label.toUpperCase()
                const dots = Math.max(2, ROW_COLUMNS(inner - COL * 2, 16 * k) - label.length - 2)
                const cell = (value: string, mine: boolean) => (
                  <span style={{ width: COL, display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 6 * k }}>
                    {/* The side that came out ahead on this line gets the accent dot. */}
                    {mine ? <span style={{ width: 7 * k, height: 7 * k, borderRadius: 4 * k, background: stamp }} /> : null}
                    <span>{value.toUpperCase().slice(0, 11)}</span>
                  </span>
                )
                return (
                  <div key={row.label} style={{ display: "flex", alignItems: "center", whiteSpace: "pre", ...text(16) }}>
                    <span>{label}</span>
                    <span style={{ flex: 1, color: FAINT }}>{` ${".".repeat(dots)}`}</span>
                    {cell(row.a, row.winner === "a")}
                    {cell(row.b, row.winner === "b")}
                  </div>
                )
              })}
            </div>
            <Dashes k={k} double />
            <div style={{ display: "flex", alignItems: "flex-end", position: "relative" }}>
              <div style={{ display: "flex", flexDirection: "column", flex: 1, gap: 2 * k }}>
                <span style={{ ...text(22), letterSpacing: 2 * k }}>TOTAL</span>
                <span style={{ ...text(12), color: FAINT }}>CONTRIBUTIONS</span>
              </div>
              <span style={{ ...text(28), width: COL, display: "flex", justifyContent: "flex-end" }}>{num(a.total)}</span>
              <span style={{ ...text(28), width: COL, display: "flex", justifyContent: "flex-end" }}>{num(b.total)}</span>
              <div
                style={{
                  position: "absolute",
                  left: inner * 0.22,
                  top: -30 * k,
                  display: "flex",
                  padding: `${4 * k}px ${12 * k}px`,
                  border: `${3.5 * k}px solid ${stamp}`,
                  borderRadius: 7 * k,
                  color: stamp,
                  ...mono,
                  fontSize: 17 * k,
                  letterSpacing: 2.5 * k,
                  transform: "rotate(-9deg)",
                  opacity: 0.88,
                }}
              >
                {payer ? `@${payer.length > 8 ? `${payer.slice(0, 7)}…` : payer} PAYS`.toUpperCase() : "SPLIT 50/50"}
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 26 * k, gap: 6 * k }}>
              <span style={{ ...text(16), letterSpacing: 4 * k }}>THANK YOU FOR SHIPPING</span>
              <span style={{ ...text(12), color: FAINT }}>{`${site}/${loginA}/vs/${loginB}`.toUpperCase()}</span>
            </div>
          </div>
          <Teeth width={width} k={k} />
        </div>
      </div>
    </div>
  )
}
