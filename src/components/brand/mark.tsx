/**
 * The Receipts mark: a receipt drawn as a 4x5 block of pixels. Ink fades row by row
 * like a dithered print, and the bottom row is toothed like a torn-off edge.
 * Plain SVG so the same geometry renders in the UI, in next/og cards and in the favicon.
 */

const CELL = 8
const GAP = 2
const COLS = 4

/** [column, row, opacity] */
export const MARK_CELLS: [number, number, number][] = [
  [0, 0, 1], [1, 0, 1], [2, 0, 1], [3, 0, 1],
  [0, 1, 0.82], [1, 1, 0.82], [2, 1, 0.82], [3, 1, 0.82],
  [0, 2, 0.62], [1, 2, 0.62], [2, 2, 0.62], [3, 2, 0.62],
  [0, 3, 0.42], [1, 3, 0.42], [2, 3, 0.42], [3, 3, 0.42],
  [0, 4, 0.24], [2, 4, 0.24],
]

export const MARK_WIDTH = COLS * CELL + (COLS - 1) * GAP // 38
export const MARK_HEIGHT = 5 * CELL + 4 * GAP // 48

export function markRects(color: string, offsetX = 0, offsetY = 0) {
  return MARK_CELLS.map(([col, row, opacity]) => ({
    key: `${col}-${row}`,
    x: offsetX + col * (CELL + GAP),
    y: offsetY + row * (CELL + GAP),
    width: CELL,
    height: CELL,
    fill: color,
    fillOpacity: opacity,
  }))
}

type MarkProps = {
  /** Rendered height in px; width follows the mark's aspect ratio. */
  size?: number
  color?: string
  className?: string
  title?: string
}

export function Mark({ size = 24, color = "currentColor", className, title }: MarkProps) {
  return (
    <svg
      width={(size * MARK_WIDTH) / MARK_HEIGHT}
      height={size}
      viewBox={`0 0 ${MARK_WIDTH} ${MARK_HEIGHT}`}
      className={className}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {markRects(color).map(({ key, ...rect }) => (
        <rect key={key} {...rect} />
      ))}
    </svg>
  )
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={className} style={{ display: "inline-flex", alignItems: "center", gap: "0.5em" }}>
      <Mark size={18} className="text-accent-brand" />
      <span style={{ letterSpacing: "-0.02em" }}>receipts</span>
    </span>
  )
}
