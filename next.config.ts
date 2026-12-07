import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    return [{
      source: "/owner/:path*",
      headers: [
        { key: "Cache-Control", value: "private, no-store" },
        { key: "Referrer-Policy", value: "same-origin" },
      ],
    }];
  },
  outputFileTracingExcludes: {
    "/*": ["./content/private/**/*"],
  },
};

export default nextConfig;
