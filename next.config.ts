import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Standalone builds run in the env-file-free Docker context.
  output: process.env.DAYTRACE_STANDALONE === "1" ? "standalone" : undefined,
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
    "/*": ["./content/fixtures/**/*", "./content/public/**/*"],
    "/share/og": ["./assets/share/Daytrace-Share.woff", "./assets/share/OFL.txt"],
  },
  outputFileTracingExcludes: {
    "/*": ["./content/private/**/*"],
  },
};

export default nextConfig;
