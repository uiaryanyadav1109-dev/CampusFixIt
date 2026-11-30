import { createHash, randomBytes } from "node:crypto"

/**
 * Generates a cryptographically random token and its SHA-256 hash.
 * Only the hash is stored in the database; the raw token is sent to the user.
 */
export function generateAuthToken(): { rawToken: string; tokenHash: string } {
  const rawToken = randomBytes(32).toString("hex")
  const tokenHash = hashAuthToken(rawToken)
  return { rawToken, tokenHash }
}

/**
 * Computes the SHA-256 hex digest of a raw verification or reset token.
 */
export function hashAuthToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex")
}

/**
 * Namespaced VerificationToken identifiers so email verification and password reset
 * tokens can never collide or be substituted for one another.
 */
export function verifyIdentifier(email: string): string {
  return `verify:${email.toLowerCase().trim()}`
}

export function resetIdentifier(email: string): string {
  return `reset:${email.toLowerCase().trim()}`
}

export { sanitizeCallbackUrl } from "@/lib/safe-redirect"
