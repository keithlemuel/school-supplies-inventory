import type { NextConfig } from "next";

/*
  What the browser is allowed to load and do on this site. Everything comes
  from the site itself: fonts are bundled by next/font and the browser never
  talks to Supabase directly, so nothing outside needs allowing. The inline
  allowances are for the small scripts and styles Next.js writes into each
  page. Applied to the built site only; the dev server needs looser rules for
  hot reloading.
*/
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://va.vercel-scripts.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self' https://vitals.vercel-insights.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  // The site may not be shown inside another site's frame.
  { key: "X-Frame-Options", value: "DENY" },
  // Files are treated as the type the server says, not what they look like.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Links leaving the site do not say which page they came from.
  { key: "Referrer-Policy", value: "no-referrer" },
  ...(process.env.NODE_ENV === "production" ? [{ key: "Content-Security-Policy", value: contentSecurityPolicy }] : []),
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
