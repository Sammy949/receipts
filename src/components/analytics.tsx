import Script from "next/script"

/**
 * Umami page views. Both values are server-only environment variables, so the
 * instance and website id stay out of the repository and the JS bundle.
 *
 * Nothing renders when either value is missing, which keeps local dev and
 * preview deployments silent. Set them on the production environment only.
 */
export function Analytics() {
  const src = process.env.UMAMI_SCRIPT_URL
  const websiteId = process.env.UMAMI_WEBSITE_ID

  if (!src || !websiteId) return null

  return <Script id="umami" src={src} data-website-id={websiteId} strategy="afterInteractive" />
}
