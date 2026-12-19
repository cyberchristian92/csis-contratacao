import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins/admin";
import { Pool } from "pg";

const globalForPg = globalThis as unknown as { __csisPgPool?: Pool };

function obterPool(): Pool {
  if (!globalForPg.__csisPgPool) {
    globalForPg.__csisPgPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 5,
    });
  }
  return globalForPg.__csisPgPool;
}

export const auth = betterAuth({
  database: obterPool(),
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  emailAndPassword: {
    enabled: true,
    // Cadastro público desativado: apenas contas autorizadas pelo administrador podem entrar.
    disableSignUp: true,
    minPasswordLength: 8,
  },
  user: {
    additionalFields: {
      perfil: {
        type: "string",
        required: false,
        defaultValue: "Planejamento",
        input: true,
      },
      orgao: {
        type: "string",
        required: false,
        defaultValue: "",
        input: true,
      },
    },
  },
  session: {
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60,
    },
  },
  trustedOrigins: [
    "http://localhost:3000",
    "http://localhost:3001",
    "https://csis-contratacoes-six.vercel.app",
    "https://csis-contratacoes-cyberchristian92-8583.vercel.app",
    "https://*.vercel.app",
  ],
  plugins: [
    admin({
      defaultRole: "user",
      adminRoles: ["admin"],
    }),
    nextCookies(),
  ],
});

export type SessaoAuth = typeof auth.$Infer.Session;
