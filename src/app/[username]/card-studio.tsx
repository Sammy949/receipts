"use client"

import { Check, Copy, Download, Link2 } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { track } from "@/lib/analytics"
import { cardQuery, type CardOptions } from "@/lib/card/options"
import { ACCENT_PRESETS, parseHex, type Theme } from "@/lib/palette"
import { cn } from "@/lib/utils"

type CardStudioProps = {
  login: string
  initialOptions: CardOptions
  caption: string
  isDemo: boolean
}

const CUSTOM = "custom"
const THEME_ITEM =
  "h-9 px-4 text-muted-foreground data-[state=on]:bg-foreground data-[state=on]:text-background hover:data-[state=on]:bg-foreground/90 hover:data-[state=on]:text-background"

export function CardStudio({ login, initialOptions, caption, isDemo }: CardStudioProps) {
  const [options, setOptions] = useState(initialOptions)
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null)
  const [copied, setCopied] = useState<"link" | "caption" | null>(null)
  const imageRef = useRef<HTMLImageElement>(null)

  const query = cardQuery(options)
  const src = `/api/card/${login}${query}`
  const downloadHref = `/api/card/${login}${query}${query ? "&" : "?"}download=1`
  const loading = loadedSrc !== src
  const isPreset = ACCENT_PRESETS.some((preset) => preset.hex === options.accent)

  // Keep the address bar in sync so a copied link reproduces the same card.
  useEffect(() => {
    window.history.replaceState(null, "", `/${login}${query}`)
  }, [login, query])

  // The first image can finish loading before hydration, so onLoad never fires for it.
  useEffect(() => {
    const image = imageRef.current
    if (image?.complete && image.naturalWidth > 0) setLoadedSrc(image.getAttribute("src"))
  }, [])

  // One event per card opened, not one per colour or background change.
  useEffect(() => {
    track("card-view", { demo: isDemo })
  }, [isDemo])

  // The native colour input fires on every drag step; wait for the hand to settle.
  const customTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  function setCustomAccent(hex: string) {
    clearTimeout(customTimer.current)
    customTimer.current = setTimeout(() => {
      const accent = parseHex(hex)
      if (accent) setOptions((current) => ({ ...current, accent }))
    }, 180)
  }

  async function copy(kind: "link" | "caption") {
    const text = kind === "link" ? `${window.location.origin}/${login}${query}` : caption
    try {
      await navigator.clipboard.writeText(text)
      track("card-copy", { target: kind, demo: isDemo })
      setCopied(kind)
      toast.success(kind === "link" ? "Link copied" : "Caption copied")
      setTimeout(() => setCopied((current) => (current === kind ? null : current)), 1600)
    } catch {
      toast.error("Couldn't copy. Select the text and copy it yourself.")
    }
  }

  return (
    <div className="pt-6 sm:pt-10">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h1 className="font-mono text-2xl tracking-tight sm:text-3xl">@{login}</h1>
        {isDemo ? <p className="text-sm text-muted-foreground">Sample data, so you can see how it works.</p> : null}
      </div>

      <div className="relative mt-6 overflow-hidden rounded-xl border border-border bg-card" aria-busy={loading}>
        {/* eslint-disable-next-line @next/next/no-img-element -- the card route already returns a sized PNG */}
        <img
          ref={imageRef}
          src={src}
          width={1600}
          height={900}
          alt={`Contribution card for @${login}`}
          onLoad={(event) => setLoadedSrc(event.currentTarget.getAttribute("src"))}
          className={cn("aspect-video h-auto w-full transition-opacity duration-200", loading && "opacity-60")}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
        <div className="flex flex-wrap items-end gap-x-10 gap-y-6">
          <fieldset>
            <legend className="mb-2 text-sm text-muted-foreground">Colour</legend>
            <div className="flex items-center gap-2">
              <ToggleGroup
                type="single"
                value={isPreset ? options.accent : CUSTOM}
                onValueChange={(accent) => {
                  if (accent && accent !== CUSTOM) setOptions((current) => ({ ...current, accent }))
                }}
                aria-label="Card colour"
                spacing={2}
              >
                {ACCENT_PRESETS.map((preset) => (
                  <ToggleGroupItem
                    key={preset.hex}
                    value={preset.hex}
                    aria-label={preset.name}
                    title={preset.name}
                    className="size-9 rounded-md p-0 data-[state=on]:bg-transparent"
                  >
                    <span
                      className="size-6 rounded-[4px] ring-offset-2 ring-offset-background in-data-[state=on]:ring-2 in-data-[state=on]:ring-foreground"
                      style={{ background: preset.hex }}
                    />
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
              <label
                className={cn(
                  "relative flex size-9 cursor-pointer items-center justify-center rounded-md hover:bg-muted focus-within:ring-3 focus-within:ring-ring/50",
                )}
                title="Pick any colour"
              >
                <span className="sr-only">Pick any colour</span>
                <span
                  className={cn(
                    "size-6 rounded-[4px] border border-dashed border-muted-foreground ring-offset-2 ring-offset-background",
                    !isPreset && "border-solid border-transparent ring-2 ring-foreground",
                  )}
                  style={isPreset ? undefined : { background: options.accent }}
                />
                <input
                  type="color"
                  value={options.accent}
                  onChange={(event) => setCustomAccent(event.target.value)}
                  className="absolute inset-0 size-full cursor-pointer opacity-0"
                />
              </label>
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-sm text-muted-foreground">Background</legend>
            <ToggleGroup
              type="single"
              variant="outline"
              value={options.theme}
              onValueChange={(theme) => {
                if (theme) setOptions((current) => ({ ...current, theme: theme as Theme }))
              }}
              aria-label="Card background"
              spacing={0}
            >
              <ToggleGroupItem value="dark" className={THEME_ITEM}>
                Dark
              </ToggleGroupItem>
              <ToggleGroupItem value="light" className={THEME_ITEM}>
                Light
              </ToggleGroupItem>
            </ToggleGroup>
          </fieldset>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="ghost" className="h-10 px-3 text-[15px]" onClick={() => copy("link")}>
            {copied === "link" ? <Check /> : <Link2 />}
            Copy link
          </Button>
          <Button asChild className="h-10 px-4 text-[15px]">
            <a
              href={downloadHref}
              download={`receipts-${login}.png`}
              onClick={() => track("card-download", { demo: isDemo })}
            >
              <Download />
              Download PNG
            </a>
          </Button>
        </div>
      </div>

      <section className="mt-12 max-w-2xl" aria-labelledby="caption-heading">
        <div className="flex items-center justify-between gap-4">
          <h2 id="caption-heading" className="text-sm text-muted-foreground">
            A caption, if you want one
          </h2>
          <Button variant="ghost" size="sm" onClick={() => copy("caption")}>
            {copied === "caption" ? <Check /> : <Copy />}
            Copy
          </Button>
        </div>
        <p className="mt-3 rounded-lg border border-border bg-card p-4 text-[15px] leading-relaxed whitespace-pre-line">
          {caption}
        </p>
      </section>
    </div>
  )
}
