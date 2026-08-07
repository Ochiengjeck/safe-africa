import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [new URL("https://res.cloudinary.com/**")],
  },
  async redirects() {
    // Legacy URLs from the old Laravel site at safeafrika.com. The old site's
    // webroot pointed at the Laravel project root instead of `public/`, so
    // Google indexed URLs like /public/about-us — redirect those directly to
    // their new destination (single hop), then catch any other /public/*
    // path Google may have indexed as a fallback.
    return [
      { source: "/about-us", destination: "/about", permanent: true },
      { source: "/contact-us", destination: "/contact", permanent: true },
      { source: "/public/about-us", destination: "/about", permanent: true },
      { source: "/public/contact-us", destination: "/contact", permanent: true },
      { source: "/public", destination: "/", permanent: true },
      { source: "/public/:path*", destination: "/:path*", permanent: true },
    ];
  },
};

export default nextConfig;
