import type { NextConfig } from "next";

// L'app és sobretot de client (Firebase al navegador), per això no activem
// Cache Components de moment.
const nextConfig: NextConfig = {
  reactStrictMode: true,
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
