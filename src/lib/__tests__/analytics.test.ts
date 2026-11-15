import { beforeEach, describe, expect, test } from "bun:test"

import { flush, track } from "../analytics"

type Call = [string, unknown]

const calls: Call[] = []
let loadListeners: Array<() => void> = []

const scriptElement = {
  addEventListener(type: string, listener: () => void) {
    if (type === "load") loadListeners.push(listener)
  },
}

function installWindow(withUmami: boolean) {
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: withUmami
      ? { umami: { track: (event: string, data?: unknown) => calls.push([event, data]) } }
      : {},
  })
}

function installDocument(element: unknown) {
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: { getElementById: (id: string) => (id === "umami-script" ? element : null) },
  })
}

describe("analytics events", () => {
  beforeEach(() => {
    calls.length = 0
    loadListeners = []
    installWindow(true)
    flush() // drain anything a previous test left queued
    calls.length = 0
    installWindow(false)
    installDocument(null)
  })

  test("holds events while the script loads, then sends them", () => {
    installDocument(scriptElement)

    track("card-view", { demo: false })
    expect(calls).toHaveLength(0)

    installWindow(true)
    for (const listener of loadListeners) listener()

    expect(calls).toEqual([["card-view", { demo: false }]])
  })

  test("sends straight through once the script is ready", () => {
    installWindow(true)

    track("card-download", { demo: true })

    expect(calls).toEqual([["card-download", { demo: true }]])
  })

  test("ignores a same-named DOM element before the script loads", () => {
    installDocument(scriptElement)
    Object.defineProperty(globalThis, "window", { configurable: true, value: { umami: scriptElement } })

    expect(() => track("card-view", { demo: true })).not.toThrow()

    installWindow(true)
    for (const listener of loadListeners) listener()
    expect(calls).toEqual([["card-view", { demo: true }]])
  })

  test("ignores events when analytics is not configured", () => {
    track("card-view", { demo: true })

    installWindow(true)
    flush()

    expect(calls).toHaveLength(0)
  })
})
