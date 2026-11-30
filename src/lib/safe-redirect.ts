/**
 * Validates that a callback/redirect URL is a safe relative application path.
 * Blocks protocol-relative URLs (//evil.com), backslashes, control characters,
 * external origins, and javascript: URIs.
 */
export function sanitizeCallbackUrl(rawUrl: string | null | undefined, fallback = "/dashboard"): string {
  if (!rawUrl || typeof rawUrl !== "string") return fallback
  const trimmed = rawUrl.trim()
  if (!trimmed.startsWith("/")) return fallback
  if (/[\x00-\x1f\x7f\\]/.test(trimmed)) return fallback
  if (trimmed.startsWith("//") || trimmed.includes("://")) return fallback

  try {
    const parsed = new URL(trimmed, "http://localhost")
    if (parsed.origin !== "http://localhost") return fallback
    if (parsed.pathname.startsWith("//")) return fallback
    return `${parsed.pathname}${parsed.search}${parsed.hash}`
  } catch {
    return fallback
  }
}
