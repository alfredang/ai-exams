import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const handlebarsBrowserBuild = require.resolve('handlebars/dist/cjs/handlebars.js');

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  // pdf-parse (AI Question and Answer Generator PDF uploads) loads pdf.js and
  // its worker at runtime; bundling them breaks the worker path.
  serverExternalPackages: ['pdf-parse', 'pdfjs-dist', '@napi-rs/canvas'],
  allowedDevOrigins: ['127.0.0.1'],
  experimental: { serverActions: { bodySizeLimit: '2mb' } },
  webpack(config) {
    // The package's Node entry registers require.extensions for .hbs files,
    // which webpack cannot support. The CJS browser build includes the same
    // compiler/runtime API without that Node-only registration side effect.
    config.resolve.alias.handlebars = handlebarsBrowserBuild;
    return config;
  },
  async headers() {
    // Search Console listed OG images (/og/product/*), fonts under
    // /_next/static and icons as "Crawled - currently not indexed" on the
    // tertiaryinfotech.com domain property, and validation failed on them.
    // noindex moves them out of that report; browsers and social previews
    // still load them normally. 2026-12-03.
    const noindex = [{ key: 'X-Robots-Tag', value: 'noindex' }];
    return [
      { source: '/og/:path*', headers: noindex },
      { source: '/_next/static/:path*', headers: noindex },
      { source: '/favicon.ico', headers: noindex },
      { source: '/icon.png', headers: noindex },
      { source: '/apple-icon.png', headers: noindex },
      { source: '/manifest.webmanifest', headers: noindex }
    ];
  },
  async redirects() {
    return [
      // Bare parents of real routes: anyone trimming a URL lands somewhere useful.
      { source: '/p', destination: '/p/support', permanent: false },
      { source: '/exam', destination: '/user-dashboard/attempts', permanent: false },
      { source: '/results', destination: '/user-dashboard/attempts', permanent: false },
      { source: '/checkout', destination: '/practice-exams', permanent: false },
      { source: '/checkout/bundle', destination: '/practice-exams', permanent: false },
      { source: '/bundles', destination: '/practice-exams', permanent: false },

      // The app uses OTP-based password reset (/forgot-password issues
      // an OTP, /verify-otp consumes it), not a magic-link `/reset-password/<token>`
      // pattern. Anyone landing on /reset-password (from an old bookmark
      // or a generic password-recovery instinct) gets pointed at the right
      // entry point instead of a bare 404.
      { source: '/reset-password', destination: '/forgot-password', permanent: true },
      { source: '/reset-password/:rest*', destination: '/forgot-password', permanent: true },

      // Two Page records ended up published — /p/terms and /p/terms-of-service —
      // both with identical "Terms of Service" content. /p/terms is the
      // canonical (shorter, the one seeded by prisma/seed.ts). Redirect the
      // long form so search engines don't see duplicate content. The DB row
      // for /p/terms-of-service can be soft-deleted later; the redirect
      // catches the URL before the route ever queries the DB. 2026-05-28.
      { source: '/p/terms-of-service', destination: '/p/terms', permanent: true },

      // Legacy /my-content URL was renamed to /user-dashboard during the
      // 2026-05-25 refactor. Internal links were updated, but external
      // bookmarks and old purchase emails still point at /my-content.
      // Redirect so those don't 404.
      { source: '/my-content', destination: '/user-dashboard', permanent: true },
      { source: '/my-content/:rest*', destination: '/user-dashboard/:rest*', permanent: true },

      // PL-500 (Power Automate RPA Developer) was retired and has no product
      // page; Search Console kept failing 404 validation on the old URL.
      // Send it to the Microsoft catalogue. 2026-10-26.
      { source: '/practice-exams/microsoft/pl-500', destination: '/practice-exams/microsoft', permanent: true },

      // Googlebot pulls "/&" and "/$" out of inlined JS and reports them as
      // 404s on the domain property. 2026-10-26.
      { source: '/&', destination: '/', permanent: true },
      { source: '/\\$', destination: '/', permanent: true }
    ];
  }
};
export default nextConfig;
