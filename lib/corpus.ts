import lei from "@/data/lei14133.json";

export type Dispositivo = {
  id: string;
  rotulo: string;
  texto: string;
  url: string;
  observacao?: string;
};

export const FONTE_LEI = { nome: lei.fonte, url: lei.url, coletadoEm: lei.coletadoEm };

export const DISPOSITIVOS: Dispositivo[] = lei.dispositivos;

const porId = new Map(DISPOSITIVOS.map((d) => [d.id, d]));

export function buscarDispositivo(id: string): Dispositivo | undefined {
  return porId.get(id);
}
