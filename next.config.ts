import type { NextConfig } from "next";

const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const csp = [
  "default-src 'self'",
  // VLibras (governo federal) na coleta acessível
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://vlibras.gov.br https://*.vlibras.gov.br",
  "style-src 'self' 'unsafe-inline' https://vlibras.gov.br https://*.vlibras.gov.br",
  "font-src 'self' data: https://vlibras.gov.br https://*.vlibras.gov.br",
  `img-src 'self' data: blob: ${supabase} https://vlibras.gov.br https://*.vlibras.gov.br`,
  `connect-src 'self' ${supabase} ${supabase.replace("https://", "wss://")} https://vlibras.gov.br https://*.vlibras.gov.br`,
  "media-src 'self' blob: https://vlibras.gov.br https://*.vlibras.gov.br",
  "worker-src 'self' blob:",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  "upgrade-insecure-requests",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        ],
      },
      // Links de resposta não devem ser indexados nem vazar o token via Referer
      { source: "/r/:token*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
};

export default nextConfig;
