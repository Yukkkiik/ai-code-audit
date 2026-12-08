import type { NextConfig } from "next";

// Proxy same-origin ke backend Laravel: cookie Sanctum tetap first-party dan tidak perlu CORS (BACKEND_URL hanya dibaca di server).
const backend = process.env.BACKEND_URL ?? "http://localhost:8000";

// Batas ZIP 50 MB + overhead multipart; bawaan Next hanya 10 MB sehingga body terpotong dan upload gagal.
// proxyTimeout: POST /ai-report menunggu LLM sinkron (AI_TIMEOUT_SECONDS di backend, 250 dtk di lokal); samakan dengan AI_REPORT_TIMEOUT_MS.
// Anti-clickjacking dan pengerasan dasar. CSP sengaja tanpa script-src (butuh nonce); HSTS diatur reverse proxy production.
const securityHeaders = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
];

const config: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  experimental: { proxyClientMaxBodySize: "51mb", proxyTimeout: 300_000 },
  async rewrites() {
    return [
      { source: "/api/v1/:path*", destination: `${backend}/api/v1/:path*` },
      { source: "/sanctum/csrf-cookie", destination: `${backend}/sanctum/csrf-cookie` },
    ];
  },
};
export default config;
