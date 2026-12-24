import { NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

export function proxy(request: NextRequest) {
  const temCookie = Boolean(getSessionCookie(request));
  if (!temCookie) {
    if (request.nextUrl.pathname.startsWith("/api/")) {
      return NextResponse.json(
        { erro: "Autenticação obrigatória. Faça login para continuar." },
        { status: 401 },
      );
    }
    const loginUrl = new URL("/login", request.url);
    const destino = `${request.nextUrl.pathname}${request.nextUrl.search}`;
    if (destino && destino !== "/") {
      loginUrl.searchParams.set("next", destino);
    }
    return NextResponse.redirect(loginUrl);
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/painel/:path*",
    "/processos/:path*",
    "/gerar/:path*",
    "/nova/:path*",
    "/cadastro/:path*",
    "/precos/:path*",
    "/contratos/:path*",
    "/auditoria/:path*",
    "/lei/:path*",
    "/usuarios/:path*",
    "/api/gerar/:path*",
    "/api/exportar/:path*",
    "/api/ficha/:path*",
    "/api/documento/:path*",
    "/api/precos/:path*",
    "/api/lei/:path*",
    "/api/usuarios/:path*",
  ],
};
