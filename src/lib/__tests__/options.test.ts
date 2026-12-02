import { describe, expect, test } from "bun:test"

import { cardQuery, parseCardOptions } from "../card/options"

describe("card options: backdrop and stickers", () => {
  test("round-trip through the link", () => {
    const options = parseCardOptions(new URLSearchParams("backdrop=kyoto-dusk&stickers=42"))
    expect(options.backdrop).toBe("kyoto-dusk")
    expect(options.stickers).toBe(42)
    expect(cardQuery(options)).toContain("backdrop=kyoto-dusk")
    expect(cardQuery(options)).toContain("stickers=42")
  })

  test("Earthrise by default, none on request, junk falls back to the default", () => {
    const plain = parseCardOptions(new URLSearchParams(""))
    expect(plain.backdrop).toBe("earthrise")
    expect(plain.stickers).toBe(0)
    expect(cardQuery(plain)).toBe("")
    const none = parseCardOptions(new URLSearchParams("backdrop=none"))
    expect(none.backdrop).toBeNull()
    expect(cardQuery(none)).toBe("?backdrop=none")
    const junk = parseCardOptions(new URLSearchParams("backdrop=../../etc&stickers=-3"))
    expect(junk.backdrop).toBe("earthrise")
    expect(junk.stickers).toBe(0)
  })
})
