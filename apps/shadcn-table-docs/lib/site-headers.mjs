// Security response headers on every path, the root included (D57). No
// Content-Security-Policy: it needs nonces for Next's inline scripts,
// PostHog and fonts. Strict-Transport-Security comes from a response header
// Transform Rule of the Cloudflare zone. next.config.mjs sends them with every
// answer of Next.js, custom-worker.mjs with the answers it gives itself.
export const SITE_HEADERS = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=()',
  },
  // Vercel's value: the s-maxage of a prerendered route let a browser show the previous release once (D22).
  { key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' },
];
