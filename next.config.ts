import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Páginas estáticas do Bryan (proposta IOEPA e protótipo navegável) servidas sem build.
  async rewrites() {
    return [
      { source: "/proposta", destination: "/proposta/index.html" },
      { source: "/prototipo", destination: "/prototipo/index.html" },
    ];
  },
};

export default nextConfig;
