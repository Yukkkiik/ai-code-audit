import type { NextConfig } from "next";

// Proxy same-origin ke backend Laravel: cookie Sanctum tetap first-party dan tidak perlu CORS (BACKEND_URL hanya dibaca di server).
const backend = process.env.BACKEND_URL ?? "http://localhost:8000";

// Batas ZIP 50 MB + overhead multipart; bawaan Next hanya 10 MB sehingga body terpotong dan upload gagal.
// proxyTimeout: POST /remediations menunggu LLM sinkron sampai ~65 dtk; samakan dengan REMEDIATION_TIMEOUT_MS.
const config: NextConfig = {
  experimental: { proxyClientMaxBodySize: "51mb", proxyTimeout: 90_000 },
  async rewrites() {
    return [
      { source: "/api/v1/:path*", destination: `${backend}/api/v1/:path*` },
      { source: "/sanctum/csrf-cookie", destination: `${backend}/sanctum/csrf-cookie` },
    ];
  },
};
export default config;
