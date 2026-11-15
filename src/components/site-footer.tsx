const LINKS = [
  { label: "website", href: "https://samuelyahaya.com" },
  { label: "github", href: "https://github.com/Sammy949" },
  { label: "linkedin", href: "https://www.linkedin.com/in/samuel-urah-yahaya/" },
  { label: "x", href: "https://x.com/I_am_SamY01/" },
  { label: "source", href: "https://github.com/Sammy949/receipts" },
]

const linkClass =
  "rounded-sm transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p>
          Made by{" "}
          <a href="https://samuelyahaya.com" target="_blank" rel="noreferrer" className={`text-foreground ${linkClass}`}>
            Samuel Urah Yahaya
          </a>
        </p>
        <nav aria-label="Samuel's links" className="flex flex-wrap gap-x-4 gap-y-2">
          {LINKS.map((link) => (
            <a key={link.label} href={link.href} target="_blank" rel="noreferrer" className={linkClass}>
              {link.label}
            </a>
          ))}
        </nav>
      </div>
    </footer>
  )
}
