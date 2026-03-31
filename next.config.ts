import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "stardewvalleywiki.com",
        pathname: "/mediawiki/images/**",
      },
    ],
  },
};

export default nextConfig;
