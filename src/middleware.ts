import { NextResponse, type NextRequest } from "next/server"

/**
 * Route protection middleware for CampusFixIt.
 *
 * Checks authentication session cookies on protected browser paths.
 * Deep role verification is enforced on the server in Server Components and API handlers.
 */
const PROTECTED_PREFIXES = [
  "/dashboard",
  "/report/new",
  "/drafts",
  "/my-reports",
  "/track",
  "/campus-map",
  "/notifications",
  "/profile",
  "/settings",
  "/community/create",
  "/community/saved",
  "/staff",
  "/admin",
]

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  )

  if (!isProtected) {
    return NextResponse.next()
  }

  const sessionToken =
    request.cookies.get("authjs.session-token")?.value ||
    request.cookies.get("__Secure-authjs.session-token")?.value ||
    request.cookies.get("next-auth.session-token")?.value ||
    request.cookies.get("__Secure-next-auth.session-token")?.value

  if (!sessionToken) {
    const loginUrl = new URL("/login", request.url)
    loginUrl.searchParams.set("callbackUrl", pathname)
    return NextResponse.redirect(loginUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    "/((?!api/auth|_next/static|_next/image|images|favicon.ico|sitemap.xml|robots.txt).*)",
  ],
}
