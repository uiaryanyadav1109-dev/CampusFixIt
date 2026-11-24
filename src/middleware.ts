import { NextResponse, type NextRequest } from 'next/server'

/**
 * Route protection middleware for CampusFixIt.
 *
 * Checks authentication session cookies on protected browser paths:
 * - /report/new
 * - /my-reports
 * - /staff/*
 * - /admin/*
 *
 * If unauthenticated, redirects to /login with callbackUrl.
 * Deep role verification is enforced on the server in Server Components and API handlers.
 */

const PROTECTED_PREFIXES = ['/report/new', '/my-reports', '/staff', '/admin']

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Check if current route is protected
  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  )

  if (!isProtected) {
    return NextResponse.next()
  }

  // Check Auth.js session cookies (standard & secure variants, plus legacy names)
  const sessionToken =
    request.cookies.get('authjs.session-token')?.value ||
    request.cookies.get('__Secure-authjs.session-token')?.value ||
    request.cookies.get('next-auth.session-token')?.value ||
    request.cookies.get('__Secure-next-auth.session-token')?.value

  if (!sessionToken) {
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('callbackUrl', pathname)
    return NextResponse.redirect(loginUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api/auth (Auth.js endpoints)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - images/ (public photography assets)
     * - favicon.ico, sitemap.xml, robots.txt
     */
    '/((?!api/auth|_next/static|_next/image|images|favicon.ico|sitemap.xml|robots.txt).*)',
  ],
}
