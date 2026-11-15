import { NextResponse } from "next/server"

import { normaliseUsername } from "@/lib/username"

/**
 * Fallback target for the username form. A submit before React hydrates does a
 * native GET instead of client-side routing, so the server has to resolve it to
 * the card route. Also covers visitors with JavaScript disabled.
 */
export function GET(request: Request) {
  const input = new URL(request.url).searchParams.get("username") ?? ""
  const login = normaliseUsername(input)
  return NextResponse.redirect(new URL(login ? `/${login}` : "/", request.url), 303)
}
