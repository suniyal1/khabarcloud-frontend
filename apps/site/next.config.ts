import type { NextConfig } from "next";

const config: NextConfig = {
  transpilePackages: ["@khabarcloud/ui", "@khabarcloud/mock-data", "@khabarcloud/config", "@khabarcloud/i18n", "@khabarcloud/theme-blocks", "@khabarcloud/flipbook", "@khabarcloud/print-schema", "@khabarcloud/print-render", "@khabarcloud/plugin-sdk", "@khabarcloud/api-client"],
  poweredByHeader: false,
  reactStrictMode: true,
};

export default config;
