import type { ReactElement, ReactNode } from "react"

import { MARK_HEIGHT, MARK_WIDTH, markRects } from "@/components/brand/mark"
import { CARD_WIDTH, PAD } from "@/lib/card/card"
import type { CardKind } from "@/lib/card/kinds"
import { languageInsight, monthInsight, MONTHS, timeOffInsight, weekInsight, WEEKDAYS } from "@/lib/contributions/insights"
import { computeStats, formatDay } from "@/lib/contributions/stats"
import type { ContributionYear } from "@/lib/contributions/types"
import type { Palette } from "@/lib/palette"

/*
 * Die-cut stickers slapped on a card, our own set: thick white border, a flat drop
 * shadow, a slight tilt. Each one is drawn at a base size of 100 on its longest side
 * and scaled. They only land in a card's empty areas (see slotsFor), picked and tilted
 * by a seed, so the same link always shows the same stickers and "Shuffle" changes them.
 *
 * Two kinds. Earned stickers say something true about this person's year (a 23-day
 * run, TypeScript main, 22 days off GitHub) and take the card's best spot: recap
 * badges spread because they're about the person. Fun stickers (LGTM, NO REFUNDS...)
 * fill the second spot for texture.
 */

const INK = "#1c1b17"
const PAPER = "#f4f1e8"
const WHITE = "#ffffff"
const mono = { fontFamily: "Geist Mono" }

/** Finish for one placed sticker: whether a corner has started to peel. */
type Fx = { peel: boolean; bg: string }
type Draw = (k: number, palette: Palette, fx: Fx) => ReactElement
type Sticker = { w: number; h: number; draw: Draw }

/** Thickness of the white die-cut edge, in sticker units (of 100). */
const EDGE = 7
/** A crisp contact shadow plus a soft lift: the two things that make it sit on the card. */
const shadow = (k: number) => `0 ${2.5 * k}px 0 rgba(0,0,0,0.35), 0 ${9 * k}px ${12 * k}px rgba(0,0,0,0.32)`

/** A sheen across the top half, the vinyl catching the light. */
function Gloss({ k, radius }: { k: number; radius: number }) {
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        right: 0,
        bottom: 0,
        borderRadius: radius * k,
        backgroundImage: "linear-gradient(160deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.08) 38%, rgba(255,255,255,0) 52%)",
      }}
    />
  )
}

/**
 * The bottom-right corner lifting off the card: the corner is cut back to the card's
 * colour and the flap shows the sticker's pale backing.
 */
function Peel({ k, bg }: { k: number; bg: string }) {
  const s = 30 * k
  return (
    <svg width={s} height={s} viewBox="0 0 22 22" style={{ position: "absolute", right: 0, bottom: 0 }}>
      <defs>
        <linearGradient id="peel-back" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#d8d4c8" />
        </linearGradient>
      </defs>
      <path d="M22 0V22H0Z" fill={bg} />
      <path d="M0 22L22 0L4 4Z" fill="rgba(0,0,0,0.38)" transform="translate(2 2)" />
      <path d="M0 22L22 0L4 4Z" fill="url(#peel-back)" />
    </svg>
  )
}

/** The white die-cut edge, shadows, gloss and (sometimes) a peeling corner, around a body. */
function DieCut({ k, radius, fx, children }: { k: number; radius: number; fx: Fx; children: ReactElement }) {
  return (
    <div
      style={{
        display: "flex",
        position: "relative",
        padding: EDGE * k,
        borderRadius: (radius + EDGE) * k,
        background: WHITE,
        boxShadow: shadow(k),
      }}
    >
      {children}
      <Gloss k={k} radius={radius + EDGE} />
      {fx.peel ? <Peel k={k} bg={fx.bg} /> : null}
    </div>
  )
}

const STICKERS: Record<string, Sticker> = {
  /** The brand badge: the mark and wordmark on the accent. */
  brand: {
    w: 120,
    h: 44,
    draw: (k, palette, fx) => (
      <DieCut k={k} radius={8} fx={fx}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 7 * k,
            width: 110 * k,
            height: 34 * k,
            padding: `0 ${11 * k}px`,
            borderRadius: 8 * k,
            background: palette.accent,
            color: palette.onAccent,
          }}
        >
          <svg width={(16 * k * MARK_WIDTH) / MARK_HEIGHT} height={16 * k} viewBox={`0 0 ${MARK_WIDTH} ${MARK_HEIGHT}`}>
            {markRects(palette.onAccent).map(({ key, ...rect }) => (
              <rect key={key} {...rect} />
            ))}
          </svg>
          <span style={{ fontSize: 17 * k, fontWeight: 500, letterSpacing: -0.4 * k }}>receipts</span>
        </div>
      </DieCut>
    ),
  },
  /** A round approval seal. */
  lgtm: {
    w: 100,
    h: 100,
    draw: (k, palette, fx) => (
      <DieCut k={k} radius={45} fx={fx}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            width: 90 * k,
            height: 90 * k,
            borderRadius: 45 * k,
            background: PAPER,
            border: `${5 * k}px solid ${palette.accent}`,
            color: INK,
          }}
        >
          <span style={{ fontSize: 26 * k, fontWeight: 500, letterSpacing: -0.8 * k, lineHeight: 1 }}>LGTM</span>
          <span style={{ ...mono, fontSize: 6 * k, letterSpacing: 0.6 * k, marginTop: 5 * k, color: "#5c5a52", whiteSpace: "nowrap" }}>LOOKS GOOD TO ME</span>
        </div>
      </DieCut>
    ),
  },
  /** An on-air style label: a live green dot, SHIPPED, and the command that did it. */
  shipped: {
    w: 112,
    h: 52,
    draw: (k, palette, fx) => (
      <DieCut k={k} radius={8} fx={fx}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            width: 102 * k,
            height: 42 * k,
            padding: `0 ${10 * k}px`,
            borderRadius: 8 * k,
            background: "#141310",
            color: WHITE,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 6 * k }}>
            <div style={{ width: 9 * k, height: 9 * k, borderRadius: 5 * k, background: "#3fb950" }} />
            <span style={{ fontSize: 15 * k, fontWeight: 500, letterSpacing: 0.4 * k, lineHeight: 1 }}>SHIPPED</span>
          </div>
          <div style={{ height: 1 * k, background: "rgba(255,255,255,0.18)", margin: `${5 * k}px 0` }} />
          <span style={{ ...mono, fontSize: 6.5 * k, color: "#3fb950", letterSpacing: 0.3 * k }}>git push origin main</span>
        </div>
      </DieCut>
    ),
  },
  /** The till's small print, as a slip. */
  refunds: {
    w: 92,
    h: 100,
    draw: (k, palette, fx) => (
      <DieCut k={k} radius={4} fx={fx}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: 82 * k,
            height: 90 * k,
            padding: `${8 * k}px ${8 * k}px`,
            borderRadius: 4 * k,
            background: PAPER,
            color: INK,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", ...mono, fontSize: 5.5 * k, color: "#5c5a52" }}>
            <span>RECEIPTS</span>
            <span>TERMS / 01</span>
          </div>
          <div style={{ height: 1 * k, background: INK, margin: `${5 * k}px 0 ${6 * k}px`, opacity: 0.7 }} />
          <span style={{ fontSize: 17 * k, fontWeight: 500, lineHeight: 0.95, letterSpacing: -0.5 * k }}>NO</span>
          <span style={{ fontSize: 17 * k, fontWeight: 500, lineHeight: 0.95, letterSpacing: -0.5 * k }}>REFUNDS.</span>
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              marginTop: "auto",
              padding: `${3 * k}px 0`,
              background: palette.accent,
              color: palette.onAccent,
              ...mono,
              fontSize: 6 * k,
              letterSpacing: 0.6 * k,
            }}
          >
            ON SHIPPED CODE
          </div>
        </div>
      </DieCut>
    ),
  },
  /** A keycap: save your work. */
  keycap: {
    w: 100,
    h: 100,
    draw: (k, palette, fx) => (
      <DieCut k={k} radius={16} fx={fx}>
        <div
          style={{
            display: "flex",
            width: 90 * k,
            height: 90 * k,
            padding: 7 * k,
            borderRadius: 16 * k,
            backgroundImage: "linear-gradient(180deg, #3a3833 0%, #24221e 100%)",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              width: 76 * k,
              height: 70 * k,
              padding: `${7 * k}px ${9 * k}px`,
              borderRadius: 11 * k,
              backgroundImage: "linear-gradient(180deg, #57544c 0%, #403d37 100%)",
              color: "#eceae0",
            }}
          >
            {/* The command glyph, drawn: Geist has no ⌘. */}
            <svg width={15 * k} height={15 * k} viewBox="0 0 24 24">
              <path
                d="M9 9V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V9z"
                fill="none"
                stroke="#eceae0"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </svg>
            <span style={{ fontSize: 34 * k, fontWeight: 500, lineHeight: 0.9, alignSelf: "flex-end" }}>S</span>
          </div>
        </div>
      </DieCut>
    ),
  },
  /** The carrier-bag classic. */
  thanks: {
    w: 100,
    h: 100,
    draw: (k, palette, fx) => (
      <DieCut k={k} radius={45} fx={fx}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            width: 90 * k,
            height: 90 * k,
            borderRadius: 45 * k,
            background: palette.accent,
            color: palette.onAccent,
          }}
        >
          <svg width={30 * k} height={30 * k} viewBox="0 0 30 30">
            <circle cx="15" cy="15" r="13" fill="none" stroke={palette.onAccent} strokeWidth="2.4" />
            <circle cx="10.5" cy="12" r="1.8" fill={palette.onAccent} />
            <circle cx="19.5" cy="12" r="1.8" fill={palette.onAccent} />
            <path d="M9 17.5 Q15 23.5 21 17.5" fill="none" stroke={palette.onAccent} strokeWidth="2.4" strokeLinecap="round" />
          </svg>
          <span style={{ fontSize: 13 * k, fontWeight: 500, letterSpacing: 0.6 * k, marginTop: 5 * k, lineHeight: 1 }}>THANK YOU</span>
          <span style={{ ...mono, fontSize: 6 * k, letterSpacing: 0.8 * k, marginTop: 3 * k }}>COME AGAIN</span>
        </div>
      </DieCut>
    ),
  },
}

/* ---------- Earned shapes: bold silhouettes that carry one fact ---------- */

/** A shape drawn as an SVG path, with the white die-cut edge and flat shadow as copies of it. */
function Cut({ k, w, h, d, fill, children }: { k: number; w: number; h: number; d: string; fill: string; children: ReactNode }) {
  // The edge and shadows are copies of the outline, stroked: a soft wide one for lift,
  // a tight dark one for contact, then the white die-cut, the colour, and a sheen.
  return (
    <div style={{ display: "flex", position: "relative", width: w * k, height: h * k }}>
      <svg width={w * k} height={h * k} viewBox={`-8 -8 ${w + 16} ${h + 16}`} style={{ position: "absolute", left: 0, top: 0 }}>
        <defs>
          <linearGradient id="cut-gloss" x1="0" y1="0" x2="0.4" y2="1">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.36" />
            <stop offset="0.45" stopColor="#ffffff" stopOpacity="0.06" />
            <stop offset="0.55" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={d} transform="translate(0 7)" fill="rgba(0,0,0,0.16)" stroke="rgba(0,0,0,0.16)" strokeWidth="18" strokeLinejoin="round" />
        <path d={d} transform="translate(0 2.5)" fill="rgba(0,0,0,0.38)" stroke="rgba(0,0,0,0.38)" strokeWidth="14" strokeLinejoin="round" />
        <path d={d} fill={WHITE} stroke={WHITE} strokeWidth="14" strokeLinejoin="round" />
        <path d={d} fill={fill} />
        <path d={d} fill="url(#cut-gloss)" />
      </svg>
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: w * k,
          height: h * k,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {children}
      </div>
    </div>
  )
}

/** An 18-point burst, the classic "you did it" shape. */
const BURST = (() => {
  const points: string[] = []
  for (let i = 0; i < 36; i++) {
    const angle = (Math.PI * i) / 18 - Math.PI / 2
    const r = i % 2 === 0 ? 50 : 43
    points.push(`${(50 + r * Math.cos(angle)).toFixed(1)} ${(50 + r * Math.sin(angle)).toFixed(1)}`)
  }
  return `M${points.join("L")}Z`
})()

const FLAME = "M50 2C60 20 82 34 82 62C82 84 67 98 50 98C33 98 18 84 18 62C18 46 28 36 34 22C38 34 43 40 49 42C47 28 45 14 50 2Z"

/** A ticket stub: notches on both sides, cut as part of the outline. */
const TICKET = "M8 0H112A8 8 0 0 0 120 8V24A8 8 0 0 0 120 40V56A8 8 0 0 0 112 64H8A8 8 0 0 0 0 56V40A8 8 0 0 0 0 24V8A8 8 0 0 0 8 0Z"

/** A luggage tag: a clipped corner on the left. */
const TAG = "M22 0H112A8 8 0 0 1 120 8V48A8 8 0 0 1 112 56H22L0 34V22Z"

const fit = (text: string, max: number, room: number) => Math.min(max, room / Math.max(1, text.length * 0.56))

const burst = (value: string, label: string): Sticker => ({
  w: 100,
  h: 100,
  draw: (k, palette) => (
    <Cut k={k} w={100} h={100} d={BURST} fill={palette.accent}>
      <span style={{ fontSize: fit(value, 30, 62) * k, fontWeight: 500, letterSpacing: -0.8 * k, lineHeight: 1, color: palette.onAccent }}>{value}</span>
      <span style={{ ...mono, fontSize: 6.8 * k, letterSpacing: 0.8 * k, marginTop: 5 * k, color: palette.onAccent, textAlign: "center", maxWidth: 62 * k }}>
        {label.toUpperCase()}
      </span>
    </Cut>
  ),
})

const flame = (value: string, label: string): Sticker => ({
  w: 100,
  h: 100,
  draw: (k, palette) => (
    <Cut k={k} w={100} h={100} d={FLAME} fill={palette.accent}>
      <span style={{ fontSize: fit(value, 34, 46) * k, fontWeight: 500, letterSpacing: -1 * k, lineHeight: 1, marginTop: 26 * k, color: palette.onAccent }}>{value}</span>
      <span style={{ ...mono, fontSize: 6.5 * k, letterSpacing: 0.8 * k, marginTop: 3 * k, color: palette.onAccent }}>{label.toUpperCase()}</span>
    </Cut>
  ),
})

const ticket = (top: string, big: string, small: string): Sticker => ({
  w: 120,
  h: 64,
  draw: (k, palette) => (
    <Cut k={k} w={120} h={64} d={TICKET} fill={PAPER}>
      <span style={{ ...mono, fontSize: 6.5 * k, letterSpacing: 1.2 * k, color: "#5c5a52" }}>{top.toUpperCase()}</span>
      <span style={{ fontSize: fit(big, 22, 92) * k, fontWeight: 500, letterSpacing: -0.6 * k, lineHeight: 1.1, color: INK, marginTop: 2 * k }}>{big}</span>
      <div style={{ width: 84 * k, height: 0, borderTop: `${1 * k}px dashed rgba(28,27,23,0.45)`, margin: `${4 * k}px 0` }} />
      <span style={{ ...mono, fontSize: 6.5 * k, letterSpacing: 0.6 * k, color: palette.accent }}>{small.toUpperCase()}</span>
    </Cut>
  ),
})

const tag = (big: string, small: string): Sticker => ({
  w: 120,
  h: 56,
  draw: (k, palette) => (
    <Cut k={k} w={120} h={56} d={TAG} fill="#151410">
      <div style={{ display: "flex", alignItems: "center", gap: 9 * k, marginLeft: 12 * k }}>
        {/* The eyelet. */}
        <div style={{ width: 9 * k, height: 9 * k, borderRadius: 5 * k, background: "#3a3732", border: `${2 * k}px solid ${PAPER}` }} />
        <div style={{ display: "flex", flexDirection: "column" }}>
          <span style={{ fontSize: fit(big, 19, 76) * k, fontWeight: 500, letterSpacing: -0.5 * k, lineHeight: 1, color: WHITE }}>{big}</span>
          <span style={{ ...mono, fontSize: 6.5 * k, letterSpacing: 1.2 * k, marginTop: 3 * k, color: palette.accent }}>{small.toUpperCase()}</span>
        </div>
      </div>
    </Cut>
  ),
})

const num = (n: number) => n.toLocaleString("en-US")

/**
 * The sticker this card's numbers have earned, if any. Every label is a plain fact from
 * the year (thresholds keep them meaningful), never a made-up number.
 */
function earnedFor(kind: CardKind, year: ContributionYear): Sticker | null {
  const stats = computeStats(year.weeks)
  switch (kind) {
    case "year":
      if (stats.longestStreak >= 5) return flame(String(stats.longestStreak), "day run")
      if (stats.activeDays >= 100) return burst(num(stats.activeDays), "days showed up")
      return null
    case "language": {
      const insight = languageInsight(year)
      if (!insight) return null
      if (insight.slices[0].share >= 0.5) return tag(insight.top.name, "main")
      const named = insight.slices.filter((s) => s.name !== "Other").length
      return named >= 3 ? burst(String(named), "languages") : null
    }
    case "week": {
      const insight = weekInsight(year.weeks)
      if (!insight) return null
      if (insight.weekendShare >= 0.25) return burst(`${Math.round(insight.weekendShare * 100)}%`, "weekend warrior")
      return ticket("my day", WEEKDAYS[insight.top], `${Math.round(insight.topShare * 100)}% of my year`)
    }
    case "month": {
      const insight = monthInsight(year.weeks)
      if (!insight) return null
      return insight.share >= 0.15
        ? burst(`${Math.round(insight.share * 100)}%`, `of my year in ${MONTHS[insight.top].slice(0, 3)}`)
        : ticket("my month", MONTHS[insight.top], `${num(insight.totals[insight.top])} contributions`)
    }
    case "timeoff": {
      const insight = timeOffInsight(year.weeks)
      if (!insight) return null
      if (insight.comeback?.shape === "streak") return flame(String(insight.comeback.streakDays), "back in a row")
      const longest = insight.comeback?.breakDays ?? insight.longestBreak?.days ?? 0
      return longest >= 14 ? burst(String(longest), "days off GitHub") : null
    }
    case "receipt":
      return stats.bestDay ? ticket("best day", formatDay(stats.bestDay.date), `${num(stats.bestDay.count)} contributions`) : null
  }
}

/** A holographic version of the brand badge: the shiny one in every pack. */
STICKERS.holo = {
  w: 120,
  h: 44,
  draw: (k, palette, fx) => (
    <DieCut k={k} radius={8} fx={fx}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 7 * k,
          width: 110 * k,
          height: 34 * k,
          padding: `0 ${11 * k}px`,
          borderRadius: 8 * k,
          backgroundImage: "linear-gradient(115deg, #ffd6ec 0%, #d4f1ff 28%, #e2ffd2 52%, #fff2bf 74%, #e9dcff 100%)",
          color: INK,
        }}
      >
        <svg width={(16 * k * MARK_WIDTH) / MARK_HEIGHT} height={16 * k} viewBox={`0 0 ${MARK_WIDTH} ${MARK_HEIGHT}`}>
          {markRects(INK).map(({ key, ...rect }) => (
            <rect key={key} {...rect} />
          ))}
        </svg>
        <span style={{ fontSize: 17 * k, fontWeight: 500, letterSpacing: -0.4 * k }}>receipts</span>
      </div>
    </DieCut>
  ),
}

const NAMES = Object.keys(STICKERS)

/** A space a sticker may fill: centre and the largest size that stays clear of content. */
type Slot = { x: number; y: number; size: number }

/** Which card edges a space touches; a sticker there may hang off the card, cropped. */
type Edge = { right?: boolean; bottom?: boolean; top?: boolean }

const RIGHT = CARD_WIDTH - PAD
/** Geist runs about 0.55em per character at weight 500 (0.5em at 400). */
const textWidth = (text: string, size: number, em = 0.55) => text.length * size * em

/**
 * Empty areas of each 16:9 card, worked out from where its text and chart actually end,
 * so a long headline or a tall bar pushes the sticker elsewhere or leaves it out.
 */
function slotsFor(kind: CardKind, year: ContributionYear): Slot[] {
  const slots: Slot[] = []
  // A space that reaches the card's padding next to an edge can run past it: up to a
  // third of the sticker hangs off, the way a sticker slapped near the edge of a print does.
  const add = (left: number, right: number, top: number, bottom: number, max: number, edge: Edge = {}) => {
    const over = max * 0.34
    if (edge.right) right = CARD_WIDTH + over
    if (edge.bottom) bottom = 900 + over
    if (edge.top) top = -over
    let size = Math.min(max, right - left - 30, bottom - top - 30)
    // Bleed, not escape: at least two thirds of the sticker stays on the card.
    const onCardWide = Math.min(right, CARD_WIDTH) - Math.max(left, 0) - 15
    const onCardTall = Math.min(bottom, 900) - Math.max(top, 0) - 15
    size = Math.min(size, onCardWide / 0.66, onCardTall / 0.66)
    // A sliver beside a long headline isn't a place for a sticker.
    if (size < 90 || onCardWide < 110 || onCardTall < 110) return
    // Centre it so the overhang never passes a third of its size: the centre stays a
    // sixth of the sticker inside every edge.
    const inset = size * 0.16
    const x = Math.max(inset, Math.min((left + right) / 2, CARD_WIDTH - inset))
    const y = Math.max(inset, Math.min((top + bottom) / 2, 900 - inset))
    slots.push({ x, y, size })
  }
  switch (kind) {
    case "year": {
      const total = year.total.toLocaleString("en-US")
      const numberSize = Math.min(250, Math.floor(930 / (0.52 * total.length)))
      const captionEnd = PAD + numberSize * 0.52 * total.length + 56 + 380
      add(captionEnd, RIGHT, 130, 450, 320, { right: true })
      add(1180, RIGHT, 765, 900, 210, { right: true, bottom: true })
      break
    }
    case "language":
      add(1120, RIGHT, 380, 592, 260, { right: true })
      add(1010, RIGHT, 700, 900, 240, { right: true, bottom: true })
      break
    case "week": {
      const insight = weekInsight(year.weeks)
      if (!insight) break
      const headlineEnd = PAD + textWidth(`${WEEKDAYS[insight.top]} was my day`, 120)
      add(headlineEnd, RIGHT, 118, 316, 230, { right: true })
      // Above the shortest bar, where the chart leaves room.
      const max = Math.max(...insight.totals)
      const barWidth = (CARD_WIDTH - PAD * 2 - 24 * 6) / 7
      const order = [1, 2, 3, 4, 5, 6, 0]
      const roomy = order
        .map((weekday, i) => ({ i, free: 330 - Math.max(6, (insight.totals[weekday] / max) * 330) - 34 }))
        .sort((a, b) => b.free - a.free)[0]
      const left = PAD + roomy.i * (barWidth + 24) - 12
      add(left, left + barWidth + 24, 400, 400 + roomy.free, 190)
      break
    }
    case "month": {
      const insight = monthInsight(year.weeks)
      if (!insight) break
      const headline = `${MONTHS[insight.top]} was my month.`
      const size = Math.min(120, Math.floor((CARD_WIDTH - PAD * 2) / (0.55 * headline.length)))
      add(PAD + textWidth(headline, size), RIGHT, 118, 330, 230, { right: true })
      // Above the quietest stretch of the chart, where the bars leave room.
      const max = Math.max(...insight.totals)
      const barWidth = (CARD_WIDTH - PAD * 2 - 16 * 11) / 12
      const free = insight.totals.map((t) => 290 - Math.max(6, (t / max) * 290) - 30)
      let best = 0
      for (let m = 0; m < 11; m++) if (Math.min(free[m], free[m + 1]) > Math.min(free[best], free[best + 1])) best = m
      const left = PAD + best * (barWidth + 16)
      add(left, left + barWidth * 2 + 16, 392, 392 + Math.min(free[best], free[best + 1]), 200)
      add(1200, RIGHT, 790, 900, 150, { right: true, bottom: true })
      break
    }
    case "timeoff": {
      const insight = timeOffInsight(year.weeks)
      if (!insight) break
      add(PAD + textWidth(`${insight.daysOff.toLocaleString("en-US")} days off GitHub.`, 112), RIGHT, 130, 300, 200, { right: true })
      add(1040, RIGHT, 345, 482, 200, { right: true })
      add(800, RIGHT, 700, 900, 230, { right: true, bottom: true })
      break
    }
    case "receipt":
      add(680, 975, 150, 470, 260)
      add(680, 975, 470, 735, 210)
      add(96, 700, 0, 140, 150, { top: true })
      break
  }
  return slots
}

/** Small, fast, deterministic: the same seed and card always give the same stickers. */
function random(seed: string) {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619)
  let a = h >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Up to two stickers for this card, in its empty areas, chosen and tilted by `seed`. */
export function Stickers({
  kind,
  year,
  seed,
  palette,
  u,
}: {
  kind: CardKind
  year: ContributionYear
  seed: number
  palette: Palette
  u: (n: number) => number
}) {
  const rand = random(`${seed}:${kind}`)
  const fun = [...NAMES].sort(() => rand() - 0.5)
  const earned = earnedFor(kind, year)
  // Biggest space first: the earned sticker gets it, a fun one takes the next.
  // A real sheet mixes sizes: one big, then a medium, and sometimes a small third.
  const slots = slotsFor(kind, year)
    .sort((a, b) => b.size - a.size)
    .slice(0, rand() < 0.55 ? 3 : 2)
  const picks = slots.map((_, i) => (i === 0 && earned ? earned : STICKERS[fun[i]]))
  const tiers = [
    [0.95, 1.05],
    [0.62, 0.82],
    [0.46, 0.6],
  ]
  return (
    <>
      {slots.map((slot, i) => {
        const sticker = picks[i]
        const [low, high] = tiers[i]
        const size = Math.max(84, slot.size * (low + rand() * (high - low)))
        const k = size / Math.max(sticker.w, sticker.h)
        const w = sticker.w * k
        const h = sticker.h * k
        const nudge = (slot.size - size) / 2
        const x = slot.x - w / 2 + (rand() - 0.5) * nudge
        const y = slot.y - h / 2 + (rand() - 0.5) * nudge
        const tilt = (rand() - 0.5) * 26
        return (
          <div
            key={i}
            style={{ position: "absolute", left: u(x), top: u(y), display: "flex", transform: `rotate(${tilt.toFixed(1)}deg)` }}
          >
            {sticker.draw(u(k), palette, { peel: rand() < 0.4, bg: palette.bg })}
          </div>
        )
      })}
    </>
  )
}

/**
 * One earned sticker on its own, drawn at `size` on its longest side, for layouts that
 * place a single sticker by hand (the Stories receipt). Null when the year hasn't earned
 * one for that card.
 */
export function EarnedSticker({
  kind,
  year,
  palette,
  size,
  u,
}: {
  kind: CardKind
  year: ContributionYear
  palette: Palette
  size: number
  u: (n: number) => number
}) {
  const sticker = earnedFor(kind, year) ?? (kind === "receipt" ? earnedFor("year", year) : null)
  if (!sticker) return null
  return sticker.draw(u(size / Math.max(sticker.w, sticker.h)), palette, { peel: false, bg: palette.bg })
}
