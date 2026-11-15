/** GitHub logins: 1-39 chars, alphanumeric or single hyphens, no leading/trailing hyphen. */
const LOGIN = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i

export function normaliseUsername(input: string): string | null {
  const trimmed = input.trim().replace(/^@/, "").replace(/^https?:\/\/(www\.)?github\.com\//i, "").replace(/\/.*$/, "")
  return LOGIN.test(trimmed) ? trimmed : null
}
