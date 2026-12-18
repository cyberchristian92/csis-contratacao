import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Proposta técnica estática servida sem build adicional.
  async rewrites() {
    return [{ source: "/proposta", destination: "/proposta/index.html" }];
  },
};

export default nextConfig;
