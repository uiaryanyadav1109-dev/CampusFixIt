import { describe, it, expect, vi, beforeEach } from "vitest"
import { POST as registerPost } from "@/app/api/v1/auth/register/route"
import { POST as verifyEmailPost } from "@/app/api/v1/auth/verify-email/route"
import { POST as forgotPasswordPost } from "@/app/api/v1/auth/forgot-password/route"
import { POST as resetPasswordPost } from "@/app/api/v1/auth/reset-password/route"
import { db } from "@/lib/db"
import { resetRateLimits } from "@/lib/rate-limit"
import {
  generateAuthToken,
  hashAuthToken,
  verifyIdentifier,
  resetIdentifier,
  sanitizeCallbackUrl,
} from "@/lib/auth-tokens"
import { env } from "@/lib/env"

describe("Authentication Flow & Security", () => {
  const domain = env.ALLOWED_EMAIL_DOMAIN

  beforeEach(() => {
    vi.clearAllMocks()
    resetRateLimits()
  })

  describe("Token & Redirect Helpers", () => {
    it("hashes tokens deterministically with SHA-256 and namespaces identifiers", () => {
      const { rawToken, tokenHash } = generateAuthToken()
      expect(rawToken).toHaveLength(64)
      expect(tokenHash).toHaveLength(64)
      expect(tokenHash).not.toBe(rawToken)
      expect(hashAuthToken(rawToken)).toBe(tokenHash)
      expect(verifyIdentifier("Student@College.edu")).toBe("verify:student@college.edu")
      expect(resetIdentifier("Student@College.edu")).toBe("reset:student@college.edu")
    })

    it("blocks open redirects and only allows safe internal paths", () => {
      expect(sanitizeCallbackUrl("/admin/reports")).toBe("/admin/reports")
      expect(sanitizeCallbackUrl("/dashboard?tab=1")).toBe("/dashboard?tab=1")
      expect(sanitizeCallbackUrl("https://evil.com/phish")).toBe("/dashboard")
      expect(sanitizeCallbackUrl("//evil.com/phish")).toBe("/dashboard")
      expect(sanitizeCallbackUrl("/\\evil.com")).toBe("/dashboard")
      expect(sanitizeCallbackUrl("javascript:alert(1)")).toBe("/dashboard")
      expect(sanitizeCallbackUrl(null, "/my-reports")).toBe("/my-reports")
    })
  })

  describe("POST /api/v1/auth/register", () => {
    it("creates a REPORTER user with hashed verification token and ignores injected privileged role", async () => {
      vi.spyOn(db.user, "findUnique").mockResolvedValue(null)
      vi.spyOn(db.user, "findFirst").mockResolvedValue(null)

      const createdUser = {
        id: "user-new-1",
        name: "Test Student",
        email: `new.student@${domain}`,
        campusId: "STU-900",
        role: "REPORTER",
        createdAt: new Date(),
      }

      const createUserSpy = vi.fn().mockResolvedValue(createdUser)
      const createTokenSpy = vi.fn().mockResolvedValue({})
      const createAuditSpy = vi.fn().mockResolvedValue({})

      vi.spyOn(db, "$transaction").mockImplementation(async (fn: any) =>
        fn({
          user: { create: createUserSpy },
          verificationToken: { create: createTokenSpy },
          auditLog: { create: createAuditSpy },
        })
      )

      const req = new Request("http://localhost:3000/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Test Student",
          email: `new.student@${domain}`,
          campusId: "STU-900",
          password: "Password123",
          confirmPassword: "Password123",
          agreedToTerms: true,
          role: "SUPER_ADMIN", // Attempted privilege escalation
        }),
      })

      const res = await registerPost(req)
      const body = await res.json()

      expect(res.status).toBe(201)
      expect(body.user.role).toBe("REPORTER")
      expect(createUserSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ role: "REPORTER" }),
        })
      )
      expect(createTokenSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            identifier: `verify:new.student@${domain}`,
          }),
        })
      )
    })

    it("rejects duplicate email with 409 CONFLICT", async () => {
      vi.spyOn(db.user, "findUnique").mockResolvedValue({ id: "existing-1" } as any)

      const req = new Request("http://localhost:3000/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Duplicate User",
          email: `dup@${domain}`,
          password: "Password123",
          confirmPassword: "Password123",
          agreedToTerms: true,
        }),
      })

      const res = await registerPost(req)
      expect(res.status).toBe(409)
    })

    it("rejects external email domains, mismatched passwords, and missing terms", async () => {
      const badReq = new Request("http://localhost:3000/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "External User",
          email: "hacker@gmail.com",
          password: "Password123",
          confirmPassword: "DifferentPassword123",
          agreedToTerms: false,
        }),
      })

      const res = await registerPost(badReq)
      expect(res.status).toBe(400)
    })

    it("enforces rate limiting after repeated registration attempts", async () => {
      vi.spyOn(db.user, "findUnique").mockResolvedValue({ id: "existing-1" } as any)

      let lastStatus = 200
      for (let i = 0; i < 12; i++) {
        const req = new Request("http://localhost:3000/api/v1/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-forwarded-for": "10.0.0.55" },
          body: JSON.stringify({
            name: "Spam User",
            email: `spam@${domain}`,
            password: "Password123",
            confirmPassword: "Password123",
            agreedToTerms: true,
          }),
        })
        const res = await registerPost(req)
        lastStatus = res.status
      }

      expect(lastStatus).toBe(429)
    })
  })

  describe("POST /api/v1/auth/verify-email", () => {
    it("verifies a valid hashed token and rejects invalid or reset-namespaced tokens", async () => {
      const { rawToken, tokenHash } = generateAuthToken()

      vi.spyOn(db.verificationToken, "findUnique").mockResolvedValue({
        identifier: `verify:alice@${domain}`,
        token: tokenHash,
        expires: new Date(Date.now() + 3600_000),
      } as any)
      vi.spyOn(db.user, "findUnique").mockResolvedValue({
        id: "user-alice",
        emailVerified: null,
        isActive: true,
      } as any)
      vi.spyOn(db, "$transaction").mockResolvedValue(undefined as any)

      const okRes = await verifyEmailPost(
        new Request("http://localhost:3000/api/v1/auth/verify-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: rawToken }),
        })
      )
      expect(okRes.status).toBe(200)

      // Reject reset-namespaced token passed to verify-email
      vi.spyOn(db.verificationToken, "findUnique").mockResolvedValue({
        identifier: `reset:alice@${domain}`,
        token: tokenHash,
        expires: new Date(Date.now() + 3600_000),
      } as any)

      const wrongNsRes = await verifyEmailPost(
        new Request("http://localhost:3000/api/v1/auth/verify-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: rawToken }),
        })
      )
      expect(wrongNsRes.status).toBe(400)
    })
  })

  describe("Forgot & Reset Password Flow", () => {
    it("returns privacy-safe success for unknown email without leaking existence", async () => {
      vi.spyOn(db.user, "findUnique").mockResolvedValue(null)

      const res = await forgotPasswordPost(
        new Request("http://localhost:3000/api/v1/auth/forgot-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: `unknown@${domain}` }),
        })
      )

      const body = await res.json()
      expect(res.status).toBe(200)
      expect(body.message).toContain("If an account exists")
    })

    it("rejects expired reset tokens and resets valid tokens", async () => {
      const { rawToken, tokenHash } = generateAuthToken()

      // Expired token
      vi.spyOn(db.verificationToken, "findUnique").mockResolvedValue({
        identifier: `reset:alice@${domain}`,
        token: tokenHash,
        expires: new Date(Date.now() - 1000),
      } as any)

      const expiredRes = await resetPasswordPost(
        new Request("http://localhost:3000/api/v1/auth/reset-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            token: rawToken,
            password: "NewPassword123",
            confirmPassword: "NewPassword123",
          }),
        })
      )
      expect(expiredRes.status).toBe(400)

      // Valid token
      vi.spyOn(db.verificationToken, "findUnique").mockResolvedValue({
        identifier: `reset:alice@${domain}`,
        token: tokenHash,
        expires: new Date(Date.now() + 3600_000),
      } as any)
      vi.spyOn(db.user, "findUnique").mockResolvedValue({
        id: "user-alice",
        name: "Alice",
        email: `alice@${domain}`,
        isActive: true,
      } as any)
      vi.spyOn(db, "$transaction").mockResolvedValue(undefined as any)

      const okRes = await resetPasswordPost(
        new Request("http://localhost:3000/api/v1/auth/reset-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            token: rawToken,
            password: "NewPassword123",
            confirmPassword: "NewPassword123",
          }),
        })
      )
      expect(okRes.status).toBe(200)
    })
  })
})
