import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ["three", "@react-three/fiber", "@react-three/drei"],
  async rewrites() {
    if (process.env.NODE_ENV === "development") {
      const apiBase = process.env.PYTHON_API_URL || "http://127.0.0.1:8000";
      return [
        {
          source: "/api/:path*",
          destination: `${apiBase}/api/:path*`,
        },
      ];
    }
    return [];
  },
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
