import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  logging: {
    // Auth action arguments and email-link URLs contain credentials.
    serverFunctions: false,
    incomingRequests: { ignore: [/\/auth\/(confirm|callback)/] },
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "3mb",
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
