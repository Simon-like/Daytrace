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
  outputFileTracingIncludes: {
    "/share/og": ["./assets/share/Daytrace-Share.woff", "./assets/share/OFL.txt"],
  },
  outputFileTracingExcludes: {
    "/*": ["./content/private/**/*"],
  },
};

export default nextConfig;
