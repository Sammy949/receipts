import { MARK_HEIGHT, MARK_WIDTH, markRects } from "@/components/brand/mark"
import { periodPhrase } from "@/lib/contributions/period"
import { computeStats, formatDay, formatFullDate, levelFor, levelThresholds, monthLabels } from "@/lib/contributions/stats"
import type { ContributionYear } from "@/lib/contributions/types"
import type { Palette } from "@/lib/palette"

/** Logical canvas. Everything is laid out at this size and multiplied by `scale`. */
export const CARD_WIDTH = 1600
export const CARD_HEIGHT = 900

export const PAD = 96

/**
 * The two canvases every card can draw on: 16:9 for link previews and posts, 9:16 for
 * Stories and Reels. A card reads its size, padding and shape from here; the story
 * layout stacks the same blocks vertically with type sized for a phone held upright.
 */
export type Layout = { w: number; h: number; pad: number; story: boolean }
export const CARD_LAYOUT: Layout = { w: CARD_WIDTH, h: CARD_HEIGHT, pad: PAD, story: false }
export const STORY_LAYOUT: Layout = { w: 1080, h: 1920, pad: 80, story: true }

/**
 * Stories apps draw over the top and bottom of a 9:16 image (progress bar and name on
 * top, the reply bar below), roughly 250px each. Anything that matters stays between.
 */
export const STORY_SAFE = { top: 250, bottom: 1670 }
const GRID_TOP = 520
const CELL_GAP = 5

const plural = (n: number, one: string, many: string) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`

type CardProps = {
  year: ContributionYear
  palette: Palette
  scale?: number
  layout?: Layout
}

/**
 * The shareable card, written for Satori (next/og): flexbox only, inline styles,
 * every element with more than one child declares display: flex.
 */
export function Card({ year, palette, scale = 1, layout = CARD_LAYOUT }: CardProps) {
  if (layout.story) return <YearStory year={year} palette={palette} scale={scale} layout={layout} />
  const u = (n: number) => n * scale
  const stats = computeStats(year.weeks)
  const thresholds = levelThresholds(year.weeks)
  const months = monthLabels(year.weeks)

  const gridWidth = CARD_WIDTH - PAD * 2
  const pitch = gridWidth / year.weeks.length
  const cell = pitch - CELL_GAP
  const gridHeight = pitch * 7 - CELL_GAP

  const total = year.total.toLocaleString("en-US")
  // Geist digits run about 0.52em wide; shrink long totals so the caption still fits beside them.
  const numberSize = Math.min(250, Math.floor(930 / (0.52 * total.length)))

  const mono = { fontFamily: "Geist Mono" }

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

      {/* The number, with its plain-language caption beside it. */}
      <div
        style={{
          position: "absolute",
          left: u(PAD),
          right: u(PAD),
          top: u(168),
          display: "flex",
          alignItems: "flex-end",
          gap: u(56),
        }}
      >
        <span
          style={{
            fontSize: u(numberSize),
            fontWeight: 500,
            letterSpacing: u(-numberSize * 0.035),
            lineHeight: 0.8,
          }}
        >
          {total}
        </span>
        <div style={{ display: "flex", flexDirection: "column", paddingBottom: u(2) }}>
          <span style={{ fontSize: u(32), letterSpacing: u(-0.5), lineHeight: 1.2 }}>contributions on GitHub</span>
          <span style={{ fontSize: u(32), letterSpacing: u(-0.5), lineHeight: 1.2 }}>{periodPhrase(year.period)}</span>
          {stats.firstDate && stats.lastDate ? (
            <span style={{ ...mono, fontSize: u(17), color: palette.muted, marginTop: u(12) }}>
              {`${formatFullDate(stats.firstDate)} → ${formatFullDate(stats.lastDate)}`}
            </span>
          ) : null}
        </div>
      </div>

      {/* Month labels. */}
      {months.map(({ week, label }) => (
        <span
          key={`${week}-${label}`}
          style={{
            position: "absolute",
            left: u(PAD + week * pitch),
            top: u(GRID_TOP - 30),
            ...mono,
            fontSize: u(15),
            color: palette.muted,
          }}
        >
          {label}
        </span>
      ))}

      {/* The contribution grid: one column per week, Sunday at the top. */}
      <div
        style={{
          position: "absolute",
          left: u(PAD),
          top: u(GRID_TOP),
          width: u(gridWidth),
          height: u(gridHeight),
          display: "flex",
        }}
      >
        {year.weeks.map((week, w) => (
          <div key={w} style={{ position: "absolute", left: u(w * pitch), top: 0, display: "flex" }}>
            {week.days.map((day) => (
              <div
                key={day.date}
                style={{
                  position: "absolute",
                  left: 0,
                  top: u(day.weekday * pitch),
                  width: u(cell),
                  height: u(cell),
                  borderRadius: u(2),
                  background: palette.levels[levelFor(day.count, thresholds)],
                  // Days of the year still to come: present, so the grid reads as a whole
                  // year, but faint enough that nobody mistakes them for days off.
                  opacity: day.future ? 0.35 : 1,
                }}
              />
            ))}
          </div>
        ))}
      </div>

      {/* Key: what a square means, for people who have never seen this graph. */}
      <div
        style={{
          position: "absolute",
          left: u(PAD),
          right: u(PAD),
          top: u(GRID_TOP + gridHeight + 22),
          height: u(24),
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <span style={{ fontSize: u(18), color: palette.muted }}>
          Each square is one day. A contribution is a piece of work saved or shared on GitHub.
        </span>
        <div style={{ display: "flex", alignItems: "center", gap: u(6), ...mono, fontSize: u(15), color: palette.muted }}>
          <span style={{ marginRight: u(6) }}>Less</span>
          {palette.levels.map((color) => (
            <div key={color} style={{ width: u(18), height: u(18), borderRadius: u(2), background: color }} />
          ))}
          <span style={{ marginLeft: u(6) }}>More</span>
        </div>
      </div>

      {/* Stats in plain words. */}
      <div
        style={{
          position: "absolute",
          left: u(PAD),
          right: u(PAD),
          top: u(797),
          height: u(28),
          display: "flex",
          alignItems: "center",
          gap: u(56),
          fontSize: u(19),
          color: palette.muted,
        }}
      >
        <Stat value={stats.activeDays.toLocaleString("en-US")} label="active days" palette={palette} u={u} />
        <Stat value={plural(stats.longestStreak, "day", "days")} label="in a row, my longest run" palette={palette} u={u} />
        {stats.bestDay ? (
          <Stat
            value={stats.bestDay.count.toLocaleString("en-US")}
            label={`on my biggest day, ${formatDay(stats.bestDay.date)}`}
            palette={palette}
            u={u}
          />
        ) : null}
      </div>
    </div>
  )
}

/** Who this is, and a quiet signature for where it came from. Shared by every card. */
export function CardHeader({
  year,
  palette,
  u: base,
  layout = CARD_LAYOUT,
}: {
  year: ContributionYear
  palette: Palette
  u: (n: number) => number
  layout?: Layout
}) {
  const displayName = year.profile.name?.trim() || year.profile.login
  const mono = { fontFamily: "Geist Mono" }
  // On a story the header reads from arm's length on a phone, so it's a size up.
  const k = layout.story ? 1.3 : 1
  const u = (n: number) => base(n * k)
  return (
    <div
      style={{
        position: "absolute",
        left: base(layout.pad),
        right: base(layout.pad),
        top: base(layout.story ? STORY_SAFE.top : 64),
        height: u(48),
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: u(16) }}>
        {year.profile.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- Satori renders plain img only
          <img
            src={year.profile.avatarUrl}
            width={u(48)}
            height={u(48)}
            style={{ borderRadius: u(24) }}
            alt=""
          />
        ) : null}
        <div style={{ display: "flex", alignItems: "center", gap: u(14) }}>
          <span style={{ fontSize: u(24), fontWeight: 500, letterSpacing: u(-0.2) }}>{displayName}</span>
          <span
            style={{
              display: "flex",
              alignItems: "center",
              height: u(32),
              // 2px of bottom padding lifts the mono glyphs to the optical centre.
              padding: `0 ${u(13)}px ${u(2)}px`,
              borderRadius: u(16),
              background: palette.pill.bg,
              color: palette.pill.text,
              ...mono,
              fontSize: u(17),
            }}
          >
            @{year.profile.login}
          </span>
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: u(10) }}>
        <svg width={u((20 * MARK_WIDTH) / MARK_HEIGHT)} height={u(20)} viewBox={`0 0 ${MARK_WIDTH} ${MARK_HEIGHT}`}>
          {markRects(palette.levels[4]).map(({ key, ...rect }) => (
            <rect key={key} {...rect} />
          ))}
        </svg>
        <span style={{ fontSize: u(20), color: palette.muted, letterSpacing: u(-0.2) }}>receipts</span>
      </div>
    </div>
  )
}

function Stat({ value, label, palette, u }: { value: string; label: string; palette: Palette; u: (n: number) => number }) {
  return (
    <div style={{ display: "flex", alignItems: "baseline", gap: u(8) }}>
      <span style={{ color: palette.fg, fontWeight: 500 }}>{value}</span>
      <span>{label}</span>
    </div>
  )
}

/**
 * The year card at 9:16. The number and its caption stack, the 53-week grid splits into
 * two half-year blocks so its squares stay big enough to read on a phone, and the stats
 * become a list.
 */
function YearStory({ year, palette, scale = 1, layout }: Required<CardProps>) {
  const u = (n: number) => n * scale
  const L = layout
  const content = L.w - L.pad * 2
  const stats = computeStats(year.weeks)
  const thresholds = levelThresholds(year.weeks)
  const months = monthLabels(year.weeks)
  const mono = { fontFamily: "Geist Mono" }

  const total = year.total.toLocaleString("en-US")
  const numberSize = Math.min(224, Math.floor(content / (0.52 * total.length)))

  const half = Math.ceil(year.weeks.length / 2)
  const blocks = [year.weeks.slice(0, half), year.weeks.slice(half)]
  const GAP = 6
  const pitch = content / half
  const cell = pitch - GAP
  const blockHeight = pitch * 7 - GAP
  const BLOCK_TOP = [784, 784 + blockHeight + 66]

  const statRows = [
    { value: stats.activeDays.toLocaleString("en-US"), label: "active days" },
    { value: plural(stats.longestStreak, "day", "days"), label: "in a row, my longest run" },
    ...(stats.bestDay ? [{ value: stats.bestDay.count.toLocaleString("en-US"), label: `on my biggest day, ${formatDay(stats.bestDay.date)}` }] : []),
  ]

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

      <div style={{ position: "absolute", left: u(L.pad), right: u(L.pad), top: u(352), display: "flex", flexDirection: "column" }}>
        <span style={{ fontSize: u(numberSize), fontWeight: 500, letterSpacing: u(-numberSize * 0.035), lineHeight: 0.8 }}>{total}</span>
        <span style={{ fontSize: u(42), letterSpacing: u(-0.6), lineHeight: 1.2, marginTop: u(32) }}>contributions on GitHub</span>
        <span style={{ fontSize: u(42), letterSpacing: u(-0.6), lineHeight: 1.2 }}>{periodPhrase(year.period)}</span>
        {stats.firstDate && stats.lastDate ? (
          <span style={{ ...mono, fontSize: u(24), color: palette.muted, marginTop: u(16) }}>
            {`${formatFullDate(stats.firstDate)} → ${formatFullDate(stats.lastDate)}`}
          </span>
        ) : null}
      </div>

      {blocks.map((weeks, b) => {
        const offset = b * half
        return (
          <div key={b} style={{ display: "flex" }}>
            {months
              .filter(({ week }) => week >= offset && week < offset + weeks.length)
              .map(({ week, label }) => (
                <span
                  key={`${week}-${label}`}
                  style={{ position: "absolute", left: u(L.pad + (week - offset) * pitch), top: u(BLOCK_TOP[b] - 40), ...mono, fontSize: u(22), color: palette.muted }}
                >
                  {label}
                </span>
              ))}
            {weeks.map((week, w) => (
              <div key={w} style={{ position: "absolute", left: u(L.pad + w * pitch), top: u(BLOCK_TOP[b]), display: "flex" }}>
                {week.days.map((day) => (
                  <div
                    key={day.date}
                    style={{
                      position: "absolute",
                      left: 0,
                      top: u(day.weekday * pitch),
                      width: u(cell),
                      height: u(cell),
                      borderRadius: u(3),
                      background: palette.levels[levelFor(day.count, thresholds)],
                      opacity: day.future ? 0.35 : 1,
                    }}
                  />
                ))}
              </div>
            ))}
          </div>
        )
      })}

      <div
        style={{
          position: "absolute",
          left: u(L.pad),
          right: u(L.pad),
          top: u(BLOCK_TOP[1] + blockHeight + 32),
          display: "flex",
          flexDirection: "column",
          gap: u(16),
        }}
      >
        <span style={{ fontSize: u(26), lineHeight: 1.35, color: palette.muted }}>
          Each square is one day. A contribution is a piece of work saved or shared on GitHub.
        </span>
      </div>

      <div style={{ position: "absolute", left: u(L.pad), right: u(L.pad), bottom: u(L.h - STORY_SAFE.bottom), display: "flex", flexDirection: "column", gap: u(14) }}>
        {statRows.map((row) => (
          <div key={row.label} style={{ display: "flex", alignItems: "baseline", gap: u(16), fontSize: u(34), color: palette.muted }}>
            <span style={{ color: palette.fg, fontWeight: 500, fontSize: u(42), letterSpacing: u(-0.8) }}>{row.value}</span>
            <span>{row.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
