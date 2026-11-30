import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // ---- Performance ----
  cacheComponents: true,
  partialPrefetching: true,

  // ---- Security headers ----
  async headers() {
    const csp = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https://*.tile.openstreetmap.org",
      "connect-src 'self' https://nominatim.openstreetmap.org",
      "font-src 'self' data:",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ].join('; ')

    const securityHeaders = [
      { key: 'Content-Security-Policy', value: csp },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Permissions-Policy', value: 'camera=(self), microphone=(), payment=(), geolocation=(self)' },
      ...(process.env.NODE_ENV === 'production'
        ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }]
        : []),
    ]

    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
    ]
  },

  // ---- Images ----
  images: {
    // Storage host added here when STORAGE_ENDPOINT is known
    remotePatterns: [],
  },


}

export default nextConfig
