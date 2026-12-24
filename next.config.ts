import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Os modelos .docx da PGE são lidos do disco pela rota /api/documento.
  outputFileTracingIncludes: {
    "/api/documento": ["./data/modelos-pge/originais/**"],
  },
  // Proposta técnica estática servida sem build adicional.
  async rewrites() {
    return [{ source: "/proposta", destination: "/proposta/index.html" }];
  },
};

export default nextConfig;
