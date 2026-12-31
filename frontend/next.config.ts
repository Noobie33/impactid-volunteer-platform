import type { NextConfig } from "next";

const configuredApiBaseUrl =
  process.env.API_BASE_URL?.trim() ||
  process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ||
  "http://localhost:5000";

const apiBaseUrl = /^https?:\/\//i.test(configuredApiBaseUrl)
  ? configuredApiBaseUrl
  : `http://${configuredApiBaseUrl}`;

const nextConfig: NextConfig = {
  output: "standalone",
  rewrites: async () => ({
    fallback: [
      {
        source: "/api/:path*",
        destination: `${apiBaseUrl.replace(/\/+$/, "")}/api/:path*`,
      },
    ],
  }),
};

export default nextConfig;
