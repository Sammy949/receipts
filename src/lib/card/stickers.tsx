import type { ReactElement } from "react"

import { MARK_HEIGHT, MARK_WIDTH, markRects } from "@/components/brand/mark"
import { CARD_WIDTH, PAD } from "@/lib/card/card"
import type { CardKind } from "@/lib/card/kinds"
import { weekInsight, timeOffInsight, WEEKDAYS } from "@/lib/contributions/insights"
import type { ContributionYear } from "@/lib/contributions/types"
import type { Palette } from "@/lib/palette"

/*
 * Die-cut stickers slapped on a card, our own set: thick white border, a flat drop
 * shadow, a slight tilt. Each one is drawn at a base size of 100 on its longest side
 * and scaled. They only land in a card's empty areas (see slotsFor), picked and tilted
 * by a seed, so the same link always shows the same stickers and "Shuffle" changes them.
 */

const INK = "#1c1b17"
const PAPER = "#f4f1e8"
const WHITE = "#ffffff"
const mono = { fontFamily: "Geist Mono" }

type Draw = (k: number, palette: Palette) => ReactElement
type Sticker = { w: number; h: number; draw: Draw }

/** The white die-cut edge and the flat shadow every sticker shares. */
function DieCut({ k, radius, children }: { k: number; radius: number; children: ReactElement }) {
  return (
    <div
      style={{
        display: "flex",
        padding: 5 * k,
        borderRadius: (radius + 5) * k,
        background: WHITE,
        boxShadow: `0 ${4 * k}px 0 rgba(0,0,0,0.28)`,
      }}
    >
      {children}
    </div>
  )
}

const STICKERS: Record<string, Sticker> = {
  /** The brand badge: the mark and wordmark on the accent. */
  brand: {
    w: 120,
    h: 44,
    draw: (k, palette) => (
      <DieCut k={k} radius={8}>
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
    draw: (k, palette) => (
      <DieCut k={k} radius={45}>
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
          <span style={{ ...mono, fontSize: 7 * k, letterSpacing: 1.2 * k, marginTop: 5 * k, color: "#5c5a52" }}>LOOKS GOOD TO ME</span>
        </div>
      </DieCut>
    ),
  },
  /** An on-air style label: a live green dot, SHIPPED, and the command that did it. */
  shipped: {
    w: 112,
    h: 52,
    draw: (k) => (
      <DieCut k={k} radius={8}>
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
    draw: (k, palette) => (
      <DieCut k={k} radius={4}>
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
    draw: (k) => (
      <DieCut k={k} radius={16}>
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
    draw: (k, palette) => (
      <DieCut k={k} radius={45}>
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

const NAMES = Object.keys(STICKERS)

/** A space a sticker may fill: centre and the largest size that stays clear of content. */
type Slot = { x: number; y: number; size: number }

const RIGHT = CARD_WIDTH - PAD
/** Geist runs about 0.55em per character at weight 500 (0.5em at 400). */
const textWidth = (text: string, size: number, em = 0.55) => text.length * size * em

/**
 * Empty areas of each 16:9 card, worked out from where its text and chart actually end,
 * so a long headline or a tall bar pushes the sticker elsewhere or leaves it out.
 */
function slotsFor(kind: CardKind, year: ContributionYear): Slot[] {
  const slots: Slot[] = []
  const add = (left: number, right: number, top: number, bottom: number, max: number) => {
    const size = Math.min(max, right - left - 30, bottom - top - 30)
    if (size >= 90) slots.push({ x: (left + right) / 2, y: (top + bottom) / 2, size })
  }
  switch (kind) {
    case "year": {
      const total = year.total.toLocaleString("en-US")
      const numberSize = Math.min(250, Math.floor(930 / (0.52 * total.length)))
      const captionEnd = PAD + numberSize * 0.52 * total.length + 56 + 380
      add(captionEnd, RIGHT, 140, 440, 230)
      add(1150, RIGHT, 760, 890, 130)
      break
    }
    case "language":
      add(1120, RIGHT, 380, 590, 190)
      add(1100, RIGHT, 690, 806, 120)
      break
    case "week": {
      const insight = weekInsight(year.weeks)
      if (!insight) break
      const headlineEnd = PAD + textWidth(`${WEEKDAYS[insight.top]} was my day`, 120)
      add(headlineEnd, RIGHT, 120, 316, 170)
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
    case "stack":
      add(PAD + textWidth("My code was born", 112), RIGHT, 150, 430, 220)
      break
    case "timeoff": {
      const insight = timeOffInsight(year.weeks)
      if (!insight) break
      add(PAD + textWidth(`${insight.daysOff.toLocaleString("en-US")} days off GitHub.`, 112), RIGHT, 140, 300, 150)
      add(1040, RIGHT, 345, 480, 130)
      add(1100, RIGHT, 700, 806, 120)
      break
    }
    case "receipt":
      add(690, 975, 170, 470, 200)
      add(690, 975, 480, 720, 180)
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
  const pool = [...NAMES].sort(() => rand() - 0.5)
  const slots = slotsFor(kind, year).slice(0, 2)
  return (
    <>
      {slots.map((slot, i) => {
        const sticker = STICKERS[pool[i]]
        const size = slot.size * (0.82 + rand() * 0.18)
        const k = size / Math.max(sticker.w, sticker.h)
        const w = sticker.w * k
        const h = sticker.h * k
        const nudge = (slot.size - size) / 2
        const x = slot.x - w / 2 + (rand() - 0.5) * nudge
        const y = slot.y - h / 2 + (rand() - 0.5) * nudge
        const tilt = (rand() - 0.5) * 26
        return (
          <div
            key={pool[i]}
            style={{ position: "absolute", left: u(x), top: u(y), display: "flex", transform: `rotate(${tilt.toFixed(1)}deg)` }}
          >
            {sticker.draw(u(k), palette)}
          </div>
        )
      })}
    </>
  )
}
