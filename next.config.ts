import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // AVIF dove il browser lo supporta, altrimenti WebP: immagini più leggere a parità di qualità.
    formats: ["image/avif", "image/webp"],
  },
};

export default nextConfig;
