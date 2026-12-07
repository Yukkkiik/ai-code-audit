import type { NextConfig } from "next";

// Proxy same-origin ke backend Laravel: cookie Sanctum tetap first-party dan tidak perlu CORS (BACKEND_URL hanya dibaca di server).
const backend = process.env.BACKEND_URL ?? "http://localhost:8000";

const config: NextConfig = {
  async rewrites() {
    return [
      { source: "/api/v1/:path*", destination: `${backend}/api/v1/:path*` },
      { source: "/sanctum/csrf-cookie", destination: `${backend}/sanctum/csrf-cookie` },
    ];
  },
};
export default config;
