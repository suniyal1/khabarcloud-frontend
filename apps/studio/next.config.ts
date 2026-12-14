import type { NextConfig } from "next";

const config: NextConfig = {
  transpilePackages: ["@khabarcloud/ui", "@khabarcloud/mock-data", "@khabarcloud/config", "@khabarcloud/i18n", "@khabarcloud/theme-blocks", "@khabarcloud/flipbook", "@khabarcloud/print-schema", "@khabarcloud/print-render", "@khabarcloud/plugin-sdk", "@khabarcloud/api-client"],
  poweredByHeader: false,
  reactStrictMode: true,
  // the browser talks only to this origin; /api goes to KhabarCloud.Bff (5080), whose HttpOnly session cookie is first-party
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${process.env.KC_API_URL ?? "http://localhost:5080"}/api/:path*` }];
  },
};

export default config;
