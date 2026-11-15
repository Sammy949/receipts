# Receipts

Your GitHub year on one clean card, in words people who don't code understand.

Type a username, get a 16:9 image of the last twelve months of contributions:
the familiar grid of days, the total, and a few plain-language stats. Pick any
accent colour and a dark or light background, then download the PNG or share
the link (it unfurls as the card).

## Run it

```sh
bun install
cp .env.example .env.local   # add a GITHUB_TOKEN to look up real users
bun run dev
```

Without a token the app still works: `/demo` renders a built-in sample year,
and real usernames show a clear "can't reach GitHub yet" message instead of
fake data.

## How it fits together

- `src/lib/contributions` fetches the public contribution calendar over
  GitHub's GraphQL API (cached for hours with `use cache`) and computes the
  stats. Lookups return typed errors instead of throwing.
- `src/lib/card` holds the card itself, written for `next/og`. One renderer
  serves the preview, the download and the Open Graph image:
  `/api/card/[username]?accent=e0623a&theme=light`, with `&download=1` for a
  2x attachment.
- `src/app/[username]` is the studio: preview, colour, background, download,
  copy link and a suggested caption.
- `assets/fonts` are Geist TTFs for the card renderer, with OpenType layout
  features stripped. See `assets/fonts/README.md` for why.

## Scripts

| Command | What it does |
| --- | --- |
| `bun run dev` | Start the dev server |
| `bun test` | Unit tests for stats, palette, usernames and the demo year |
| `bun run typecheck` | TypeScript, no emit |
| `bun run lint` | ESLint |
| `bun run build` | Production build |

## Roadmap

Lines of code, counted honestly (lockfiles, generated files and data removed),
through a read-only GitHub App and an optional local command for private and
client repos that sends only daily totals.
