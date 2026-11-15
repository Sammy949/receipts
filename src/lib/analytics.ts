export type AnalyticsData = Record<string, string | number | boolean>

type Umami = { track: (event: string, data?: AnalyticsData) => void }

declare global {
  interface Window {
    umami?: Umami
  }
}

// A deferred script can still be loading when the first event fires, so hold
// events until it runs. The script element is in the initial HTML, so its load
// event is a reliable signal, and nothing is held when analytics is not set up.
let pending: Array<{ event: string; data?: AnalyticsData }> = []

export function track(event: string, data?: AnalyticsData) {
  if (typeof window === "undefined") return

  if (typeof window.umami?.track === "function") {
    window.umami.track(event, data)
    return
  }

  const script = document.getElementById("umami-script")
  if (!script) return

  pending.push({ event, data })
  script.addEventListener("load", flush, { once: true })
}

export function flush() {
  if (typeof window === "undefined" || typeof window.umami?.track !== "function") return
  const events = pending
  pending = []
  for (const { event, data } of events) window.umami.track(event, data)
}
