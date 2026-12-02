"use client"

import { useRouter } from "next/navigation"
import { useId, useState, useTransition } from "react"

import { Button } from "@/components/ui/button"
import { normaliseUsername } from "@/lib/username"

type UsernameFormProps = {
  defaultValue?: string
  autoFocus?: boolean
  submitLabel?: string
}

export function UsernameForm({ defaultValue = "", autoFocus, submitLabel = "Print my receipt" }: UsernameFormProps) {
  const router = useRouter()
  const inputId = useId()
  const errorId = useId()
  const [value, setValue] = useState(defaultValue)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const login = normaliseUsername(value)
    if (!login) {
      setError(value.trim() ? "That isn't a valid GitHub username." : "Type a GitHub username first.")
      return
    }
    setError(null)
    // Remember who typed their own name, so the studio can greet them by it (and not
    // greet everyone who opens a shared link as if they were that person).
    try {
      window.sessionStorage.setItem("receipts:greet", login.toLowerCase())
    } catch {
      // Storage blocked: the studio uses its neutral opener.
    }
    startTransition(() => router.push(`/${login}`))
  }

  return (
    // The action is a fallback for a submit before React hydrates, which would
    // otherwise do a native GET to "/?username=..." and stay on the page.
    <form onSubmit={submit} action="/api/username" method="get" noValidate className="w-full max-w-xl">
      <label htmlFor={inputId} className="sr-only">
        GitHub username
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <div
          className="flex h-12 w-full items-center rounded-lg sm:flex-1 border border-input bg-card pl-4 transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/30 aria-invalid:border-destructive"
          aria-invalid={error ? true : undefined}
        >
          <span className="font-mono text-[15px] text-muted-foreground select-none">github.com/</span>
          <input
            id={inputId}
            name="username"
            value={value}
            onChange={(event) => {
              setValue(event.target.value)
              if (error) setError(null)
            }}
            autoFocus={autoFocus}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder="username"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            className="h-full min-w-0 flex-1 bg-transparent pr-4 font-mono text-[15px] text-foreground outline-none placeholder:text-muted-foreground/60"
          />
        </div>
        <Button type="submit" disabled={pending} className="h-12 px-5 text-[15px]">
          {pending ? "Loading…" : submitLabel}
        </Button>
      </div>
      <p id={errorId} role="alert" className="mt-2 min-h-5 text-sm text-destructive">
        {error}
      </p>
    </form>
  )
}
