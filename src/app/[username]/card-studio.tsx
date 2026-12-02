"use client"

import { zipSync } from "fflate"
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Link2,
  Loader2,
  Pause,
  Play,
  Shuffle,
  Smartphone,
  Users,
  Volume2,
  VolumeX,
  X,
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useRef, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { track } from "@/lib/analytics"
import { SeasonTitle } from "@/components/season-title"
import { BACKDROP_LABELS, BACKDROP_NAMES, type BackdropName } from "@/lib/card/backdrop-names"
import { CARD_LABELS, hasStoryFormat, withCard, type CardKind } from "@/lib/card/kinds"
import { cardQuery, type CardOptions } from "@/lib/card/options"
import { ROLLING } from "@/lib/contributions/period"
import { createMusic, TRACK, type Music } from "@/lib/music"
import { ACCENT_PRESETS, parseHex, type Theme } from "@/lib/palette"
import { normaliseUsername } from "@/lib/username"
import { cn } from "@/lib/utils"

type CardStudioProps = {
  login: string
  initialOptions: CardOptions
  /** Cards this person's year has enough in it for, main card first. */
  cards: CardKind[]
  initialCard: CardKind
  /** Play the set on arrival: a fresh visit, not a link to a card or a chosen year. */
  autoplayOnArrival: boolean
  /** Calendar years on offer, newest first, worked out on the server for today. */
  years: string[]
  caption: string
  /** Who and how much, for the opener that plays before the cards on arrival. */
  opener: { name: string | null; avatarUrl: string | null; total: number }
  isDemo: boolean
}

const CUSTOM = "custom"
/** How long each card stays up while the set plays. */
const SLIDE_MS = 5000

/**
 * The set plays once through on arrival, as a preview, then rests on the main card.
 * "off": stopped for good (any press in the studio, or it finished). "paused": the
 * pause button, resumable. Copy and download act on the visible card, so the timer
 * must never move it while someone is reaching for them.
 */
type Autoplay = "playing" | "paused" | "off"
const NONE = "none"
/** A new sticker arrangement, never the one already showing. */
const newSeed = (current: number) => {
  let seed = current
  while (seed === current) seed = 1 + Math.floor(Math.random() * 99998)
  return seed
}
const THEME_ITEM =
  "h-9 px-4 text-muted-foreground data-[state=on]:bg-foreground data-[state=on]:text-background hover:data-[state=on]:bg-foreground/90 hover:data-[state=on]:text-background"

export function CardStudio({
  login,
  initialOptions,
  cards,
  initialCard,
  autoplayOnArrival,
  years,
  caption,
  opener,
  isDemo,
}: CardStudioProps) {
  const [options, setOptions] = useState(initialOptions)
  const [active, setActive] = useState<CardKind>(initialCard)
  const [loaded, setLoaded] = useState<Set<string>>(() => new Set())
  const [copied, setCopied] = useState<"link" | "caption" | null>(null)
  const [autoplay, setAutoplay] = useState<Autoplay>("off")
  const [hovering, setHovering] = useState(false)
  const [focused, setFocused] = useState(false)
  const [tabHidden, setTabHidden] = useState(false)
  // Music is on by default; the speaker button mutes it.
  const [sound, setSound] = useState(true)
  // Browsers hold audio until the first tap, click or key press on the page.
  const [audioLocked, setAudioLocked] = useState(true)
  /** The arrival opener: null when not showing, else the greeting to show. */
  const [intro, setIntro] = useState<{ greet: string | null } | null>(null)
  /** When the first gesture unlocked audio; a press on the speaker in that moment means "start". */
  const unlockedAt = useRef(0)
  const [bundling, setBundling] = useState(false)
  /** Which single download is being prepared or was just saved, for the button's feedback. */
  const [saving, setSaving] = useState<{ which: "card" | "story"; state: "busy" | "done" } | null>(null)
  /** Downloads already under way, by URL: hovering a button starts one, the click reuses it. */
  const warming = useRef(new Map<string, Promise<Blob>>())
  const music = useRef<Music | null>(null)
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const longPressed = useRef(false)
  /** Set synchronously, so a long press and the context menu it also fires can't both start a bundle. */
  const bundlingNow = useRef(false)
  const trackRef = useRef<HTMLDivElement>(null)
  const running = autoplay === "playing" && !hovering && !focused && !tabHidden

  const query = cardQuery(options)
  const activeQuery = withCard(query, active)
  const srcFor = (kind: CardKind) => `/api/card/${login}${withCard(query, kind)}`
  const downloadHref = `/api/card/${login}${activeQuery}${activeQuery ? "&" : "?"}download=1`
  const storyHref = `${downloadHref}&format=story`
  // Year choices: this year, last year, and the rolling view GitHub's profile shows.
  // Calendar years only; the rolling view stays reachable for old links that use it.
  const periods = options.period === ROLLING ? [...years, ROLLING] : years
  const periodHref = (period: string) => {
    const params = new URLSearchParams(cardQuery({ ...options, period }).slice(1))
    params.set("period", period)
    return `/${login}?${params}`
  }
  const isPreset = ACCENT_PRESETS.some((preset) => preset.hex === options.accent)
  const markLoaded = (src: string | null) => src && setLoaded((current) => new Set(current).add(src))

  // The address bar follows colour and background only. Browsing the set doesn't
  // rewrite it; "Copy link" and the download add the card being looked at.
  useEffect(() => {
    window.history.replaceState(null, "", `/${login}${query}`)
  }, [login, query])

  // Images can finish loading before hydration, so onLoad never fires for them.
  useEffect(() => {
    trackRef.current?.querySelectorAll("img").forEach((image) => {
      if (image.complete && image.naturalWidth > 0) markLoaded(image.getAttribute("src"))
    })
  }, [])

  // Play only for a fresh visit: a link to a specific card should stay on it. Starts
  // on the first frame after hydration, the earliest the motion preference is known.
  // A fresh visit opens with a short greeting and the total counting up, then the
  // slideshow takes over. The person who typed their own name gets "Hey Linus"; someone
  // opening a shared link gets a neutral opener instead.
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (cards.length < 2 || !autoplayOnArrival || reduce) return
    let greet: string | null = null
    try {
      if (window.sessionStorage.getItem("receipts:greet") === login.toLowerCase()) {
        greet = opener.name?.trim().split(/\s+/)[0] || `@${login}`
      }
    } catch {
      // Storage blocked: neutral opener.
    }
    const frame = requestAnimationFrame(() => setIntro({ greet }))
    return () => cancelAnimationFrame(frame)
  }, [cards.length, autoplayOnArrival, login, opener.name])

  function endIntro() {
    // The greeting is used once: a reload or a shared link afterwards gets the neutral one.
    try {
      window.sessionStorage.removeItem("receipts:greet")
    } catch {
      // Storage blocked: nothing to clear.
    }
    setIntro(null)
    setAutoplay("playing")
  }

  useEffect(() => {
    const onVisibility = () => setTabHidden(document.hidden)
    document.addEventListener("visibilitychange", onVisibility)
    return () => document.removeEventListener("visibilitychange", onVisibility)
  }, [])

  const stopAutoplay = () => setAutoplay("off")

  // The music follows the slideshow: it plays while the cards move and fades out when
  // they stop, pause, or the tab is hidden.
  useEffect(() => {
    const engine = createMusic()
    music.current = engine
    // The first gesture anywhere unlocks audio; until then the speaker shows it's waiting.
    const unlock = () => {
      unlockedAt.current = performance.now()
      engine.unlock()
      setAudioLocked(false)
      window.removeEventListener("pointerdown", unlock, true)
      window.removeEventListener("keydown", unlock, true)
    }
    window.addEventListener("pointerdown", unlock, true)
    window.addEventListener("keydown", unlock, true)
    return () => {
      window.removeEventListener("pointerdown", unlock, true)
      window.removeEventListener("keydown", unlock, true)
      engine.dispose()
    }
  }, [])
  useEffect(() => {
    music.current?.setPlaying(sound && running)
  }, [sound, running, audioLocked])

  /** Mute and unmute. Unmuting with the slideshow stopped starts it again: music needs motion. */
  function toggleSound() {
    // The first tap on a waiting speaker means "start", not "mute". (State has already
    // re-rendered by the click, so this checks the moment of unlock, not audioLocked.)
    if (sound && performance.now() - unlockedAt.current < 350) {
      if (autoplay !== "playing" && cards.length > 1) setAutoplay("playing")
      return
    }
    if (sound) return setSound(false)
    setSound(true)
    if (autoplay !== "playing" && cards.length > 1) setAutoplay("playing")
  }

  /**
   * Every card at once, at download quality: shared straight to the phone's share sheet
   * when it can take files (so they go to Instagram or Photos in one go), a zip otherwise.
   */
  async function downloadAll() {
    if (bundlingNow.current) return
    bundlingNow.current = true
    stopAutoplay()
    setBundling(true)
    try {
      const files = await Promise.all(
        cards.map(async (kind) => {
          const url = `/api/card/${login}${withCard(query, kind)}`
          const response = await fetch(`${url}${url.includes("?") ? "&" : "?"}download=1`)
          if (!response.ok) throw new Error(`${kind}: ${response.status}`)
          const name = `receipts-${login}${kind === "year" ? "" : `-${kind}`}.png`
          return new File([await response.blob()], name, { type: "image/png" })
        }),
      )
      const touch = window.matchMedia("(pointer: coarse)").matches
      if (touch && navigator.canShare?.({ files })) {
        await navigator.share({ files, title: `@${login}'s receipt` })
      } else {
        const entries: Record<string, Uint8Array> = {}
        for (const file of files) entries[file.name] = new Uint8Array(await file.arrayBuffer())
        const zip = new Blob([zipSync(entries, { level: 0 }) as BlobPart], { type: "application/zip" })
        const link = document.createElement("a")
        link.href = URL.createObjectURL(zip)
        link.download = `receipts-${login}-all.zip`
        link.click()
        setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
      }
      track("card-download", { demo: isDemo, card: "all", count: files.length })
      toast.success(`All ${files.length} cards`)
    } catch (error) {
      // Closing the share sheet isn't a failure.
      if (!(error instanceof DOMException && error.name === "AbortError")) toast.error("Couldn't get every card. Try again.")
    } finally {
      bundlingNow.current = false
      setBundling(false)
    }
  }

  /** Start rendering a download before the click lands (hover, focus, touch), once per URL. */
  function warm(url: string) {
    let job = warming.current.get(url)
    if (!job) {
      job = fetch(url).then((response) => {
        if (!response.ok) throw new Error(String(response.status))
        return response.blob()
      })
      // A failed warm-up shouldn't stick: the click tries again.
      job.catch(() => warming.current.delete(url))
      warming.current.set(url, job)
    }
    return job
  }

  /**
   * Save one image with feedback: the button says it's preparing straight away (a 2x
   * render takes a moment), then says saved. Uses the warm-up if hovering started one.
   */
  async function save(which: "card" | "story", url: string, filename: string) {
    if (saving?.state === "busy") return
    stopAutoplay()
    setSaving({ which, state: "busy" })
    try {
      const blob = await warm(url)
      const link = document.createElement("a")
      link.href = URL.createObjectURL(blob)
      link.download = filename
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
      track("card-download", { demo: isDemo, card: active, format: which })
      setSaving({ which, state: "done" })
      setTimeout(() => setSaving((current) => (current?.state === "done" ? null : current)), 1800)
    } catch {
      warming.current.delete(url)
      setSaving(null)
      toast.error("Couldn't save that card. Try again.")
    }
  }

  // Press and hold on a touch screen: the phone's version of a right-click.
  const holdForAll = {
    onPointerDown: (event: React.PointerEvent) => {
      // A touch has no hover, so the press itself starts preparing the file.
      void warm(downloadHref).catch(() => {})
      if (event.pointerType !== "touch") return
      longPressed.current = false
      pressTimer.current = setTimeout(() => {
        longPressed.current = true
        void downloadAll()
      }, 550)
    },
    onPointerUp: () => pressTimer.current && clearTimeout(pressTimer.current),
    onPointerLeave: () => pressTimer.current && clearTimeout(pressTimer.current),
    onContextMenu: (event: React.MouseEvent) => {
      event.preventDefault()
      void downloadAll()
    },
  }

  // Changing colour or background (by keyboard too) counts as taking over, like a press.
  function updateOptions(change: (current: CardOptions) => CardOptions) {
    stopAutoplay()
    setOptions(change)
  }

  /** The active pill finished filling: next card, or rest on the finale (the receipt). */
  function advance() {
    const next = cards[cards.indexOf(active) + 1]
    if (next) return show(next)
    setAutoplay("off")
  }

  /**
   * Slide index a dot, arrow key or the timer is scrolling to. While set, the scroll
   * position doesn't pick the active card: mid-flight it still shows the old slide,
   * which made the pill jump back and step through every dot in between.
   */
  const scrollingTo = useRef<number | null>(null)
  /** Track width the last time the resize observer ran (see onScroll). */
  const trackWidth = useRef(0)

  function show(kind: CardKind) {
    const track = trackRef.current
    const index = cards.indexOf(kind)
    if (!track || index < 0) return
    setActive(kind)
    const left = index * track.clientWidth
    if (Math.abs(track.scrollLeft - left) < 2) return
    scrollingTo.current = index
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    track.scrollTo({ left, behavior: reduce ? "instant" : "smooth" })
  }

  // Swiping (or trackpad scrolling) picks the card that is mostly in view.
  function onScroll() {
    const track = trackRef.current
    if (!track) return
    // A width change (resize, rotation) shifts scrollLeft by itself; that isn't a
    // swipe. The resize observer puts the active card back in view instead.
    if (track.clientWidth !== trackWidth.current) return
    if (scrollingTo.current !== null) {
      if (Math.abs(track.scrollLeft - scrollingTo.current * track.clientWidth) < 2) scrollingTo.current = null
      return
    }
    const kind = cards[Math.round(track.scrollLeft / track.clientWidth)]
    if (kind && kind !== active) setActive(kind)
  }

  /** A hand on the track mid-flight takes over from a dot, key or timer scroll. */
  const takeOver = () => {
    scrollingTo.current = null
  }

  // Keep the visible slide on the active card whenever the track changes width. This
  // is also how a link to a card lands on it: the streamed page can mount the track at
  // zero width, so a scroll on mount would compute 0px and stay on the first slide.
  const activeRef = useRef(active)
  useEffect(() => {
    activeRef.current = active
  }, [active])
  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    const observer = new ResizeObserver(() => {
      const width = track.clientWidth
      trackWidth.current = width
      if (!width) return
      const index = cards.indexOf(activeRef.current)
      if (Math.abs(track.scrollLeft - index * width) < 2) return
      scrollingTo.current = index
      track.scrollTo({ left: index * width, behavior: "instant" })
    })
    observer.observe(track)
    return () => observer.disconnect()
  }, [cards])

  function onDotKey(event: React.KeyboardEvent) {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0
    if (!step) return
    event.preventDefault()
    stopAutoplay()
    const next = cards[(cards.indexOf(active) + step + cards.length) % cards.length]
    show(next)
    document.getElementById(`dot-${next}`)?.focus()
  }

  // Pause while someone is looking at the card or working the controls.
  const holdProps = {
    onPointerEnter: () => setHovering(true),
    onPointerLeave: () => setHovering(false),
    onFocus: () => setFocused(true),
    onBlur: (event: React.FocusEvent) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
    },
  }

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
      if (accent) updateOptions((current) => ({ ...current, accent }))
    }, 180)
  }

  async function copy(kind: "link" | "caption") {
    stopAutoplay()
    const text = kind === "link" ? `${window.location.origin}/${login}${activeQuery}` : caption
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
    <div
      className="pt-6 sm:pt-10"
      // Any press outside the dots and play button means "I've got it from here".
      onPointerDownCapture={(event) => {
        if (!(event.target as Element).closest("[data-carousel-nav]")) stopAutoplay()
      }}
    >
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <h1 className="text-[28px] leading-tight font-medium tracking-tight sm:text-4xl">
          <SeasonTitle period={options.period} owner={login} />
        </h1>
        {/* Split the bill sits up here, in view from the start; the demo also gets its note. */}
        <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-2">
          {isDemo ? <p className="text-sm text-muted-foreground">Sample data, so you can see how it works.</p> : null}
          <SplitWith login={login} />
        </div>
      </div>

      {/* One slide per card. Swipe on touch, scroll sideways on a trackpad, or use the dots. */}
      <div className="relative mt-6">
      <div
        ref={trackRef}
        onScroll={onScroll}
        onWheel={(event) => {
          if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
            takeOver()
            stopAutoplay()
          }
        }}
        onPointerDown={takeOver}
        {...holdProps}
        role={cards.length > 1 ? "region" : undefined}
        aria-roledescription={cards.length > 1 ? "carousel" : undefined}
        aria-label={cards.length > 1 ? "Cards" : undefined}
        className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-xl border border-border bg-card [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {cards.map((kind, index) => {
          const src = srcFor(kind)
          return (
            <div
              key={kind}
              id={`slide-${kind}`}
              role={cards.length > 1 ? "group" : undefined}
              aria-roledescription={cards.length > 1 ? "slide" : undefined}
              aria-label={cards.length > 1 ? `${index + 1} of ${cards.length}: ${CARD_LABELS[kind]}` : undefined}
              aria-busy={!loaded.has(src)}
              className="w-full shrink-0 snap-center"
            >
              <div className="relative aspect-video w-full">
                {/* eslint-disable-next-line @next/next/no-img-element -- the card route already returns a sized PNG */}
                <img
                  src={src}
                  width={1600}
                  height={900}
                  alt={`${CARD_LABELS[kind]} card for @${login}`}
                  onLoad={(event) => markLoaded(event.currentTarget.getAttribute("src"))}
                  className={cn("h-full w-full transition-opacity duration-200", !loaded.has(src) && "opacity-60")}
                />
                {loaded.has(src) ? null : <CardSkeleton />}
              </div>
            </div>
          )
        })}
      </div>

        {intro ? (
          <Opener
            greet={intro.greet}
            login={login}
            avatarUrl={opener.avatarUrl}
            total={opener.total}
            period={options.period}
            onDone={endIntro}
          />
        ) : null}
      </div>

      {cards.length > 1 ? (
        <div className="mt-3 flex items-center gap-2 sm:grid sm:grid-cols-[1fr_auto_1fr] sm:gap-4">
          {/* Three even columns from tablet up: the card's name, the count in the middle, the
              controls. A phone is too narrow for that, so the count sits beside the name. */}
          <p className="text-sm" aria-live={autoplay === "playing" ? "off" : "polite"}>
            {CARD_LABELS[active]}
            <span className="sr-only">
              , {cards.indexOf(active) + 1} of {cards.length}
            </span>
          </p>
          <p aria-hidden className="font-mono text-sm text-muted-foreground tabular-nums">
            {cards.indexOf(active) + 1} of {cards.length}
          </p>

          <div data-carousel-nav className="ml-auto flex items-center gap-1 sm:ml-0 sm:justify-self-end">
            <div role="group" aria-label="Choose a card" className="flex items-center" onKeyDown={onDotKey}>
              {cards.map((kind) => {
                const isActive = kind === active
                return (
                  <button
                    key={kind}
                    id={`dot-${kind}`}
                    type="button"
                    aria-label={CARD_LABELS[kind]}
                    aria-current={isActive ? "true" : undefined}
                    tabIndex={isActive ? 0 : -1}
                    onClick={() => {
                      stopAutoplay()
                      show(kind)
                    }}
                    className="group flex h-9 items-center justify-center px-1.5 focus-visible:outline-none"
                  >
                    <span
                      className={cn(
                        "relative block h-2 overflow-hidden rounded-full bg-muted-foreground/35 transition-[width,background-color] duration-300 ease-out group-hover:bg-muted-foreground/60 group-focus-visible:ring-3 group-focus-visible:ring-ring/50 motion-reduce:transition-none",
                        isActive ? "w-8" : "w-2",
                        isActive && autoplay === "off" && "bg-foreground group-hover:bg-foreground",
                      )}
                    >
                      {isActive && autoplay !== "off" ? (
                        <PillFill key={active} running={running} onDone={advance} />
                      ) : null}
                    </span>
                  </button>
                )
              })}
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="size-9 text-muted-foreground hover:text-foreground"
              aria-label={autoplay === "playing" ? "Pause slideshow" : "Play slideshow"}
              onClick={() => setAutoplay((current) => (current === "playing" ? "paused" : "playing"))}
            >
              {autoplay === "playing" ? <Pause /> : <Play />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className={cn("relative size-9 hover:text-foreground", sound ? "text-foreground" : "text-muted-foreground")}
              aria-label={sound ? "Mute music" : "Unmute music"}
              aria-pressed={!sound}
              title={
                sound && audioLocked
                  ? "Music starts when you tap or click anywhere"
                  : `${TRACK.title} by ${TRACK.artist} (${TRACK.licence})`
              }
              onClick={toggleSound}
            >
              {sound ? <Volume2 /> : <VolumeX />}
              {/* Sound is on but the browser is still holding it: a small pulse says so. */}
              {sound && audioLocked ? (
                <span aria-hidden className="absolute top-1.5 right-1.5 size-1.5 animate-pulse rounded-full bg-accent-brand motion-reduce:animate-none" />
              ) : null}
            </Button>
          </div>
        </div>
      ) : null}

      {/* Below the cards: what you can change on the left, what you can take away on the right. */}
      <div className="mt-8 grid gap-4 lg:grid-cols-2" {...holdProps}>
        <section aria-labelledby="customise-heading" className="min-w-0 rounded-xl border border-border bg-card p-5">
          <h2 id="customise-heading" className="text-sm font-medium">
            Customise
          </h2>
          <div className="mt-3 divide-y divide-border">
            <div
              role="group"
              aria-labelledby="colour-label"
              className="flex flex-wrap items-center justify-between gap-3 py-3"
            >
              <span id="colour-label" className="text-sm text-muted-foreground">
                Colour
              </span>
              <div className="flex items-center gap-2">
                <ToggleGroup
                  type="single"
                  value={isPreset ? options.accent : CUSTOM}
                  onValueChange={(accent) => {
                    if (accent && accent !== CUSTOM) updateOptions((current) => ({ ...current, accent }))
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
            </div>
            <div
              role="group"
              aria-labelledby="year-label"
              className="flex flex-wrap items-center justify-between gap-3 py-3"
            >
              <span id="year-label" className="text-sm text-muted-foreground">
                Year
              </span>
              <YearStrip periods={periods} current={options.period} hrefFor={periodHref} />
            </div>
            <div
              role="group"
              aria-labelledby="background-label"
              className="flex flex-wrap items-center justify-between gap-3 py-3"
            >
              <span id="background-label" className="text-sm text-muted-foreground">
                Background
              </span>
              <ToggleGroup
                type="single"
                variant="outline"
                value={options.theme}
                onValueChange={(theme) => {
                  if (theme)
                    updateOptions((current) => ({
                      ...current,
                      theme: theme as Theme,
                    }))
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
            </div>
            <div role="group" aria-labelledby="backdrop-label" className="flex flex-wrap items-center justify-between gap-3 py-3">
              <span id="backdrop-label" className="text-sm text-muted-foreground">
                Backdrop
              </span>
              {/* ASCII landscapes behind the card, faint enough to keep the numbers first. */}
              <ToggleGroup
                type="single"
                variant="outline"
                value={options.backdrop ?? NONE}
                onValueChange={(value) => {
                  if (value) updateOptions((current) => ({ ...current, backdrop: value === NONE ? null : (value as BackdropName) }))
                }}
                aria-label="Card backdrop"
                spacing={2}
                className="grid w-full grid-cols-3 sm:grid-cols-6"
              >
                <ToggleGroupItem value={NONE} className={cn(THEME_ITEM, "w-full px-2")}>
                  None
                </ToggleGroupItem>
                {BACKDROP_NAMES.map((name) => (
                  <ToggleGroupItem key={name} value={name} className={cn(THEME_ITEM, "w-full px-2")}>
                    {BACKDROP_LABELS[name]}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>
            <div role="group" aria-labelledby="stickers-label" className="flex flex-wrap items-center justify-between gap-3 pt-3">
              <span id="stickers-label" className="text-sm text-muted-foreground">
                Stickers
              </span>
              <div className="flex items-center gap-2">
                {options.stickers !== 0 ? (
                  <Button
                    variant="ghost"
                    className="h-9 px-3 text-muted-foreground hover:text-foreground"
                    onClick={() => updateOptions((current) => ({ ...current, stickers: newSeed(current.stickers ?? 0) }))}
                  >
                    <Shuffle />
                    Shuffle
                  </Button>
                ) : null}
                <ToggleGroup
                  type="single"
                  variant="outline"
                  value={options.stickers !== 0 ? "on" : "off"}
                  onValueChange={(value) => {
                    // On goes back to this person's own arrangement; Shuffle picks another.
                    if (value) updateOptions((current) => ({ ...current, stickers: value === "on" ? null : 0 }))
                  }}
                  aria-label="Stickers"
                  spacing={0}
                >
                  <ToggleGroupItem value="off" className={THEME_ITEM}>
                    Off
                  </ToggleGroupItem>
                  <ToggleGroupItem value="on" className={THEME_ITEM}>
                    On
                  </ToggleGroupItem>
                </ToggleGroup>
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="share-heading" className="flex min-w-0 flex-col rounded-xl border border-border bg-card p-5">
          <h2 id="share-heading" className="text-sm font-medium">
            Share
          </h2>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Button asChild className="h-10 px-4 text-[15px]">
              <a
                href={downloadHref}
                download={`receipts-${login}${active === "year" ? "" : `-${active}`}.png`}
                onClick={(event) => {
                  event.preventDefault()
                  // A long press already fetched them all; don't also save this one.
                  if (longPressed.current) {
                    longPressed.current = false
                    return
                  }
                  void save("card", downloadHref, `receipts-${login}${active === "year" ? "" : `-${active}`}.png`)
                }}
                onPointerEnter={() => warm(downloadHref)}
                onFocus={() => warm(downloadHref)}
                aria-busy={saving?.which === "card" && saving.state === "busy"}
                {...holdForAll}
              >
                {bundling || (saving?.which === "card" && saving.state === "busy") ? (
                  <Loader2 className="animate-spin" />
                ) : saving?.which === "card" ? (
                  <Check />
                ) : (
                  <Download />
                )}
                {bundling
                  ? "Getting all…"
                  : saving?.which === "card"
                    ? saving.state === "busy"
                      ? "Preparing…"
                      : "Saved"
                    : "Download PNG"}
              </a>
            </Button>
            {hasStoryFormat(active) ? (
              <Button asChild variant="outline" className="h-10 px-4 text-[15px]">
                <a
                  href={storyHref}
                  download={`receipts-${login}-${active}-story.png`}
                  onClick={(event) => {
                    event.preventDefault()
                    void save("story", storyHref, `receipts-${login}-${active}-story.png`)
                  }}
                  onPointerEnter={() => warm(storyHref)}
                  onFocus={() => warm(storyHref)}
                  aria-busy={saving?.which === "story" && saving.state === "busy"}
                >
                  {saving?.which === "story" ? saving.state === "busy" ? <Loader2 className="animate-spin" /> : <Check /> : <Smartphone />}
                  {saving?.which === "story" ? (saving.state === "busy" ? "Preparing…" : "Saved") : "For Stories"}
                </a>
              </Button>
            ) : null}
            <Button variant="ghost" className="h-10 px-3 text-[15px]" onClick={() => copy("link")}>
              {copied === "link" ? <Check /> : <Link2 />}
              Copy link
            </Button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Right-click Download, or press and hold on a phone, for all {cards.length} cards at once.
          </p>
          <div className="mt-5 flex items-center justify-between gap-4">
            <h3 id="caption-heading" className="text-sm text-muted-foreground">
              A caption, if you want one
            </h3>
            <Button variant="ghost" size="sm" onClick={() => copy("caption")}>
              {copied === "caption" ? <Check /> : <Copy />}
              Copy
            </Button>
          </div>
          <p
            aria-labelledby="caption-heading"
            className="mt-2 flex-1 rounded-lg border border-border bg-background/60 p-4 text-[15px] leading-relaxed whitespace-pre-line"
          >
            {caption}
          </p>
        </section>
      </div>
    </div>
  )
}

/**
 * The timer inside the active dot. Web Animations rather than a CSS keyframe so it
 * can pause and resume in place, and so the "done" signal comes from the same clock
 * that draws the fill. Remounted (by key) for each card, so it always starts empty.
 */
function PillFill({ running, onDone }: { running: boolean; onDone: () => void }) {
  const ref = useRef<HTMLSpanElement>(null)
  const animation = useRef<Animation>(null)
  const done = useRef(onDone)
  useEffect(() => {
    done.current = onDone
  })

  useEffect(() => {
    const fill = ref.current?.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], {
      duration: SLIDE_MS,
      easing: "linear",
      fill: "forwards",
    })
    if (!fill) return
    fill.pause()
    fill.onfinish = () => done.current()
    animation.current = fill
    return () => fill.cancel()
  }, [])

  useEffect(() => {
    if (running) animation.current?.play()
    else animation.current?.pause()
  }, [running])

  // Starts empty via inline transform, which the animation then drives. Not Tailwind's
  // scale-x-0: that sets the separate CSS `scale` property, which multiplies with the
  // animated transform and kept the fill invisible.
  return (
    <span
      ref={ref}
      aria-hidden
      className="absolute inset-0 origin-left rounded-full bg-foreground"
      style={{ transform: "scaleX(0)" }}
    />
  )
}

/**
 * Stands in for a card while its image renders (half a second to a couple of seconds).
 * Shaped like the cards: the header row, the big headline or number, the picture and a
 * footnote. It fades in after a beat so quick swaps don't flash, and holds still under
 * reduced motion.
 */
function CardSkeleton() {
  const block = "rounded-md bg-muted-foreground/15"
  return (
    <div
      aria-hidden
      className={cn(
        "absolute inset-0 flex animate-[skeleton-in_200ms_ease-out_250ms_both] flex-col gap-[6%] bg-card px-[6%] py-[6%] motion-reduce:animate-none",
      )}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="size-[clamp(16px,2.5vw,28px)] rounded-full bg-muted-foreground/15" />
          <div className={cn(block, "h-3 w-24")} />
        </div>
        <div className={cn(block, "h-3 w-16")} />
      </div>
      <div className="flex flex-1 animate-pulse flex-col gap-[5%] motion-reduce:animate-none">
        <div className={cn(block, "h-[24%] w-1/2")} />
        <div className={cn(block, "h-3 w-2/5")} />
        <div className={cn(block, "mt-auto h-[32%]")} />
        <div className={cn(block, "h-3 w-3/5")} />
      </div>
    </div>
  )
}

/**
 * Every year this account has contributions in, newest first, as a strip that scrolls
 * sideways when there are more than fit, with arrows at whichever end has more. Links,
 * not state: a different year has different cards, so the server works out the set again.
 */
function YearStrip({ periods, current, hrefFor }: { periods: string[]; current: string; hrefFor: (period: string) => string }) {
  const strip = useRef<HTMLDivElement>(null)
  const [more, setMore] = useState({ left: false, right: false })

  const measure = useCallback(() => {
    const el = strip.current
    if (!el) return
    setMore({ left: el.scrollLeft > 2, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 2 })
  }, [])

  useEffect(() => {
    const el = strip.current
    if (!el) return
    // Start with the selected year in view, then keep the arrows honest as it scrolls or resizes.
    el.querySelector<HTMLElement>('[aria-current="page"]')?.scrollIntoView({ inline: "nearest", block: "nearest" })
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [measure])

  const nudge = (direction: -1 | 1) => strip.current?.scrollBy({ left: direction * 160, behavior: "smooth" })
  const arrow = "flex size-9 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"

  return (
    <div className="flex min-w-0 flex-1 items-center justify-end gap-1">
      {more.left ? (
        <button type="button" aria-label="Newer years" className={arrow} onClick={() => nudge(-1)}>
          <ChevronLeft className="size-4" />
        </button>
      ) : null}
      <div
        ref={strip}
        onScroll={measure}
        className="flex min-w-0 snap-x gap-2 overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {periods.map((period) => {
          const selected = period === current
          return (
            <Link
              key={period}
              href={hrefFor(period)}
              scroll={false}
              aria-current={selected ? "page" : undefined}
              className={cn(
                "flex h-9 shrink-0 snap-start items-center rounded-md border border-input px-3.5 text-sm text-muted-foreground tabular-nums hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                selected && "border-foreground bg-foreground text-background hover:bg-foreground/90 hover:text-background",
              )}
            >
              {period === ROLLING ? "12 months" : period}
            </Link>
          )
        })}
      </div>
      {more.right ? (
        <button type="button" aria-label="Older years" className={arrow} onClick={() => nudge(1)}>
          <ChevronRight className="size-4" />
        </button>
      ) : null}
    </div>
  )
}

/**
 * The few seconds before the cards: who it is, then the year's total counting up like a
 * till display, then it gets out of the way. Any press skips it. Never shown under
 * reduced motion; without JavaScript it simply never appears.
 */
function Opener({
  greet,
  login,
  avatarUrl,
  total,
  period,
  onDone,
}: {
  greet: string | null
  login: string
  avatarUrl: string | null
  total: number
  period: string
  onDone: () => void
}) {
  const [shown, setShown] = useState(0)
  const [leaving, setLeaving] = useState(false)
  const done = useRef(onDone)
  useEffect(() => {
    done.current = onDone
  })

  useEffect(() => {
    const start = performance.now() + 700
    const COUNT = 1500
    let frame = 0
    const tick = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - start) / COUNT))
      setShown(Math.round(total * (1 - Math.pow(1 - p, 3))))
      if (p < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    // Hold on the full number for a beat, fade, hand over to the slideshow.
    const leave = setTimeout(() => setLeaving(true), 700 + COUNT + 1100)
    const end = setTimeout(() => done.current(), 700 + COUNT + 1100 + 450)
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(leave)
      clearTimeout(end)
    }
  }, [total])

  const season = period === ROLLING ? "last 12 months" : period
  return (
    <button
      type="button"
      onClick={() => done.current()}
      aria-label="Skip intro"
      className={cn(
        "absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-xl bg-card text-center transition-opacity duration-500",
        leaving ? "opacity-0" : "animate-[skeleton-in_300ms_ease-out_both] opacity-100",
      )}
    >
      {avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- a GitHub avatar, already sized
        <img src={avatarUrl} alt="" width={72} height={72} className="size-12 rounded-full ring-2 ring-border sm:size-[72px]" />
      ) : null}
      <p className="text-xl font-medium tracking-tight sm:text-4xl">
        {greet ? `Hey ${greet}.` : `@${login}'s ${season},`}
        <span className="block text-muted-foreground">{greet ? `Let's print your ${season}.` : "printing now."}</span>
      </p>
      <p className="font-mono text-4xl tracking-tight tabular-nums sm:text-7xl">
        {shown.toLocaleString("en-US")}
      </p>
      <p className="font-mono text-xs tracking-[0.25em] text-muted-foreground uppercase">contributions</p>
    </button>
  )
}

/**
 * "Split the bill": put this year next to a friend's on one receipt. A button by the
 * title that opens into a username field in place; Enter goes to /<this>/vs/<friend>,
 * Escape closes it. That page checks the friend exists before showing anything.
 */
function SplitWith({ login }: { login: string }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [friend, setFriend] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [going, setGoing] = useState(false)

  if (!open) {
    return (
      <Button variant="outline" className="h-9 px-3" onClick={() => setOpen(true)}>
        <Users />
        Split the bill
      </Button>
    )
  }
  return (
    <form
      className="flex flex-col items-end gap-1"
      onKeyDown={(event) => {
        if (event.key === "Escape") setOpen(false)
      }}
      onSubmit={(event) => {
        event.preventDefault()
        const other = normaliseUsername(friend)
        if (!other) return setError(friend.trim() ? "That isn't a valid GitHub username." : "Type a friend's username.")
        if (other.toLowerCase() === login.toLowerCase()) return setError("Pick someone else to split with.")
        setGoing(true)
        router.push(`/${login}/vs/${other}`)
      }}
    >
      <div className="flex items-center gap-2">
        <div className="flex h-9 w-48 items-center rounded-md border border-input bg-card pl-3 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/30">
          <span className="font-mono text-sm text-muted-foreground select-none">@</span>
          <input
            aria-label="Friend's GitHub username"
            value={friend}
            onChange={(event) => {
              setFriend(event.target.value)
              setError(null)
            }}
            placeholder="friend"
            autoFocus
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            className="h-full min-w-0 flex-1 bg-transparent px-1 font-mono text-sm outline-none placeholder:text-muted-foreground/60"
          />
        </div>
        <Button type="submit" className="h-9 px-3" disabled={going}>
          {going ? <Loader2 className="animate-spin" /> : null}
          {going ? "Splitting…" : "Split"}
        </Button>
        <Button type="button" variant="ghost" size="icon" className="size-9 text-muted-foreground" aria-label="Close" onClick={() => setOpen(false)}>
          <X />
        </Button>
      </div>
      {error ? (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </form>
  )
}
