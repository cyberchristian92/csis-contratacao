// Hash SHA-256 do conteúdo gerado, para registrar na trilha e comparar versões.
export async function sha256(texto: string): Promise<string> {
  const dados = new TextEncoder().encode(texto);
  const h = await crypto.subtle.digest("SHA-256", dados);
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
