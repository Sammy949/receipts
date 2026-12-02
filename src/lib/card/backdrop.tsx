import alpineDawn from "ascii.rest/pieces/alpine-dawn"
import earthrise from "ascii.rest/pieces/earthrise"
import kyotoDusk from "ascii.rest/pieces/kyoto-dusk"
import oceanSunset from "ascii.rest/pieces/ocean-sunset"
import tokyoRain from "ascii.rest/pieces/tokyo-rain"

import type { BackdropName } from "@/lib/card/backdrop-names"

/*
 * ASCII landscapes behind a card, from ascii.rest (MIT, by @bas3line). One still frame
 * of each scene is drawn as a dot field in the card's accent: the denser the character,
 * the bigger the dot. The faintest level is left out so the scene keeps real dark
 * space and stays readable behind text. Statically imported, so only these five ship.
 */

const PIECES: Record<BackdropName, () => (t: number) => string> = {
  earthrise,
  "alpine-dawn": alpineDawn,
  "kyoto-dusk": kyotoDusk,
  "ocean-sunset": oceanSunset,
  "tokyo-rain": tokyoRain,
}

/** Dot size as a share of the cell, by character density. "·" and spaces draw nothing. */
const DOT: Record<string, number> = { "•": 0.5, "●": 0.86 }
const OTHER = 0.5

/** The frame the backdrop shows: a moment where every scene has its subject in view. */
const MOMENT = 4

const pathCache = new Map<string, string>()

/**
 * The scene as one SVG path in card units, cropped to cover the canvas like
 * background-size: cover. One path, not a rect per dot: thousands of elements made
 * Satori slow.
 */
function scenePath(name: BackdropName, width: number, height: number): string {
  const key = `${name}:${width}x${height}`
  const hit = pathCache.get(key)
  if (hit) return hit
  const rows = PIECES[name]()(MOMENT).split("\n")
  const cols = Math.max(...rows.map((row) => row.length))
  const cell = Math.max(width / cols, height / rows.length)
  const offsetX = (width - cols * cell) / 2
  const offsetY = (height - rows.length * cell) / 2
  let d = ""
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const ch = row[x]
      if (ch === " " || ch === "·") continue
      const size = (DOT[ch] ?? OTHER) * cell
      const left = offsetX + x * cell + (cell - size) / 2
      const top = offsetY + y * cell + (cell - size) / 2
      if (left + size < 0 || top + size < 0 || left > width || top > height) continue
      d += `M${left.toFixed(1)} ${top.toFixed(1)}h${size.toFixed(1)}v${size.toFixed(1)}h-${size.toFixed(1)}z`
    }
  })
  pathCache.set(key, d)
  return d
}

/** The backdrop layer, absolutely filling a card of `width` x `height` (logical units). */
export function Backdrop({
  name,
  width,
  height,
  color,
  opacity,
  u,
}: {
  name: BackdropName
  width: number
  height: number
  color: string
  opacity: number
  u: (n: number) => number
}) {
  return (
    <svg
      width={u(width)}
      height={u(height)}
      viewBox={`0 0 ${width} ${height}`}
      style={{ position: "absolute", left: 0, top: 0, opacity }}
    >
      <path d={scenePath(name, width, height)} fill={color} />
    </svg>
  )
}
