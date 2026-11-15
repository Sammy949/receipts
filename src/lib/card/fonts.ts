import "server-only"

import { readFile } from "node:fs/promises"
import { join } from "node:path"

const dir = join(process.cwd(), "assets/fonts")

let cached: Promise<{ name: string; data: Buffer; weight: 400 | 500; style: "normal" }[]> | null = null

/** Geist TTFs for Satori, which can't read the woff2 files the site itself uses. */
export function cardFonts() {
  cached ??= Promise.all([
    readFile(join(dir, "Geist-Regular.ttf")).then((data) => ({ name: "Geist", data, weight: 400 as const, style: "normal" as const })),
    readFile(join(dir, "Geist-Medium.ttf")).then((data) => ({ name: "Geist", data, weight: 500 as const, style: "normal" as const })),
    readFile(join(dir, "GeistMono-Regular.ttf")).then((data) => ({ name: "Geist Mono", data, weight: 400 as const, style: "normal" as const })),
  ])
  return cached
}
