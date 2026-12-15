import { describe, expect, it } from "vitest";
import {
  criarEventoTrilha,
  diffLinhas,
  verificarCadeia,
  type EventoTrilha,
} from "@/lib/trilha";

describe("trilha de auditoria hash-chain", () => {
  it("encadeia eventos e valida integridade ponta a ponta", async () => {
    const trilha: EventoTrilha[] = [];
    trilha.push(
      await criarEventoTrilha(trilha, {
        processoId: "p1",
        ator: "Ana",
        perfil: "Planejamento",
        acao: "ETP v1 criado",
        detalhe: "Minuta inicial",
        hashConteudo: "abc",
      }),
    );
    trilha.push(
      await criarEventoTrilha(trilha, {
        processoId: "p1",
        ator: "Ana",
        perfil: "Agente de Contratação",
        acao: "ETP v1 assinado",
        detalhe: "Aprovação registrada",
        hashConteudo: "abc",
      }),
    );

    expect(trilha[1].prevHash).toBe(trilha[0].hash);
    const res = await verificarCadeia(trilha);
    expect(res.integra).toBe(true);
    expect(res.eventosVerificados).toBe(2);
  });

  it("detecta adulteração de conteúdo ou quebra de cadeia", async () => {
    const trilha: EventoTrilha[] = [];
    trilha.push(
      await criarEventoTrilha(trilha, {
        processoId: "p1",
        ator: "Ana",
        perfil: "Planejamento",
        acao: "Evento 1",
        detalhe: "Original",
      }),
    );
    trilha.push(
      await criarEventoTrilha(trilha, {
        processoId: "p1",
        ator: "Ana",
        perfil: "Planejamento",
        acao: "Evento 2",
        detalhe: "Segundo",
      }),
    );

    const adulterada = trilha.map((e, i) => (i === 0 ? { ...e, detalhe: "Alterado sem permissão" } : e));
    const res = await verificarCadeia(adulterada);
    expect(res.integra).toBe(false);
    expect(res.erroEmSeq).toBe(1);
  });
});

describe("comparação de versões (diff)", () => {
  it("identifica linhas iguais, removidas e adicionadas", () => {
    const diff = diffLinhas("linha A\nlinha B\nlinha C", "linha A\nlinha B2\nlinha C\nlinha D");
    expect(diff.some((l) => l.tipo === "removido" && l.texto === "linha B")).toBe(true);
    expect(diff.some((l) => l.tipo === "adicionado" && l.texto === "linha B2")).toBe(true);
    expect(diff.some((l) => l.tipo === "adicionado" && l.texto === "linha D")).toBe(true);
    expect(diff.some((l) => l.tipo === "igual" && l.texto === "linha A")).toBe(true);
  });
});
