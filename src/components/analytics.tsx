/**
 * Umami page views and custom events. Both values are server-only environment
 * variables, so the instance and website id stay out of the repository and the
 * JS bundle.
 *
 * Nothing renders when either value is missing, which keeps local dev and
 * preview deployments silent. Set them on the production environment only.
 */
export function Analytics() {
  const src = process.env.UMAMI_SCRIPT_URL
  const websiteId = process.env.UMAMI_WEBSITE_ID

  if (!src || !websiteId) return null

  // Async, not defer: this host's TTFB has been over a second, and a deferred
  // third-party script holds DOMContentLoaded (and hydration) until it lands.
  return <script id="umami-script" src={src} data-website-id={websiteId} async />
}
