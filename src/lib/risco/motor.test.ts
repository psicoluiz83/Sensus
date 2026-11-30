import { describe, expect, it } from "vitest";
import {
  agruparPorAnonimato,
  aplicarAjusteClinico,
  calcularMatrizRisco,
  exposicaoItem,
  matriz5x5,
  type Dimensao,
  type Ghe,
  type Pergunta,
  type RespostaBruta,
} from "./index";

const dims: Dimensao[] = [
  { id: "EQ", codigo: "EQ", nome: "Exigências Quantitativas", polaridade: "NEGATIVA", pesoSeveridade: 3, critica: false },
  { id: "AS", codigo: "AS", nome: "Apoio Social", polaridade: "POSITIVA", pesoSeveridade: 3, critica: false },
  { id: "ASS", codigo: "ASS", nome: "Assédio", polaridade: "NEGATIVA", pesoSeveridade: 5, critica: true },
];
const pergs: Pergunta[] = [
  { id: "eq1", dimensaoId: "EQ", invertida: false },
  { id: "eq2", dimensaoId: "EQ", invertida: true },
  { id: "as1", dimensaoId: "AS", invertida: false },
  { id: "as2", dimensaoId: "AS", invertida: true },
  { id: "ass1", dimensaoId: "ASS", invertida: false },
];

/** Gera n respondentes no GHE com as respostas dadas por pergunta. */
function gerar(gheId: string, n: number, valores: Record<string, number>, prefixo = gheId): RespostaBruta[] {
  const out: RespostaBruta[] = [];
  for (let i = 0; i < n; i++) {
    for (const [perguntaId, valor] of Object.entries(valores)) {
      out.push({ tokenAnonimo: `${prefixo}-${i}`, gheId, perguntaId, valor });
    }
  }
  return out;
}

describe("exposicaoItem", () => {
  it("mantém item direto de dimensão de risco", () => {
    expect(exposicaoItem(3, false, "NEGATIVA")).toBe(3);
  });
  it("inverte item invertido", () => {
    expect(exposicaoItem(4, true, "NEGATIVA")).toBe(0);
  });
  it("converte dimensão de proteção em exposição", () => {
    expect(exposicaoItem(4, false, "POSITIVA")).toBe(0); // muito apoio = sem exposição
  });
  it("aplica as duas conversões em item invertido de dimensão de proteção", () => {
    expect(exposicaoItem(4, true, "POSITIVA")).toBe(4); // "sinto-me isolado: sempre"
  });
  it("rejeita valor fora da escala", () => {
    expect(() => exposicaoItem(5, false, "NEGATIVA")).toThrow(RangeError);
  });
});

describe("agruparPorAnonimato", () => {
  const ghes: Ghe[] = [
    { id: "ADM", nome: "Administrativo", paiId: null },
    { id: "FIN", nome: "Financeiro", paiId: "ADM" },
    { id: "RH", nome: "Recursos Humanos", paiId: "ADM" },
    { id: "OPE", nome: "Operação", paiId: null },
    { id: "LOG", nome: "Logística", paiId: null },
  ];

  it("exibe isolados os GHEs com n >= 5", () => {
    const r = agruparPorAnonimato(ghes, new Map([["OPE", 12], ["LOG", 8]]), 5);
    expect(r.grupos.map((g) => [g.chave, g.escopo])).toEqual(
      expect.arrayContaining([["OPE", "GHE"], ["LOG", "GHE"]]),
    );
    expect(r.geral?.nRespondentes).toBe(20);
  });

  it("agrupa subsetores pequenos no departamento superior", () => {
    const r = agruparPorAnonimato(ghes, new Map([["FIN", 3], ["RH", 2], ["OPE", 10]]), 5);
    const adm = r.grupos.find((g) => g.chave === "ADM")!;
    expect(adm.escopo).toBe("AGRUPADO");
    expect(adm.nRespondentes).toBe(5);
    expect(adm.ghesIncluidos.sort()).toEqual(["FIN", "RH"]);
    expect(r.ghesAgrupados.sort()).toEqual(["FIN", "RH"]);
  });

  it("aplica supressão complementar quando o resíduo fica abaixo de k", () => {
    // LOG tem 3 (abaixo de k) e não tem pai: sem supressão, seria descoberto por
    // subtração (geral - OPE - ADM). O menor grupo publicado deve ser absorvido.
    const r = agruparPorAnonimato(ghes, new Map([["LOG", 3], ["OPE", 6], ["ADM", 20]]), 5);
    expect(r.grupos.find((g) => g.chave === "OPE")).toBeUndefined();
    const resto = r.grupos.find((g) => g.escopo === "DEMAIS_SETORES")!;
    expect(resto.nRespondentes).toBe(9);
    expect(resto.ghesIncluidos.sort()).toEqual(["LOG", "OPE"]);
  });

  it("garante partição: todo grupo >= k e soma igual ao total", () => {
    const contagens = new Map([["FIN", 4], ["RH", 7], ["ADM", 1], ["OPE", 2], ["LOG", 9]]);
    const r = agruparPorAnonimato(ghes, contagens, 5);
    for (const g of r.grupos) expect(g.nRespondentes).toBeGreaterThanOrEqual(5);
    const soma = r.grupos.reduce((s, g) => s + g.nRespondentes, 0);
    expect(soma).toBe(23);
    const todos = r.grupos.flatMap((g) => g.ghesIncluidos);
    expect(new Set(todos).size).toBe(todos.length); // disjuntos
  });

  it("bloqueia tudo quando a empresa inteira tem menos de k", () => {
    const r = agruparPorAnonimato(ghes, new Map([["OPE", 2], ["LOG", 2]]), 5);
    expect(r.bloqueadoTotal).toBe(true);
    expect(r.grupos).toHaveLength(0);
    expect(r.geral).toBeNull();
  });
});

describe("calcularMatrizRisco", () => {
  const ghes: Ghe[] = [
    { id: "OPE", nome: "Operação", paiId: null, totalColaboradoresAtivos: 10 },
    { id: "ADM", nome: "Administrativo", paiId: null, totalColaboradoresAtivos: 4 },
  ];

  it("nunca produz resultado com menos de k respondentes", () => {
    const respostas = [
      ...gerar("OPE", 6, { eq1: 4, eq2: 0, as1: 0, as2: 4, ass1: 0 }),
      ...gerar("ADM", 3, { eq1: 1, eq2: 3, as1: 4, as2: 0, ass1: 0 }),
    ];
    const s = calcularMatrizRisco({ dimensoes: dims, perguntas: pergs, respostas, ghes });
    for (const r of s.resultados) expect(r.nRespondentes).toBeGreaterThanOrEqual(5);
    expect(s.resultados.some((r) => r.grupo.chave === "ADM")).toBe(false);
  });

  it("classifica exposição máxima como CRITICO com severidade 3+ e probabilidade 5", () => {
    const respostas = gerar("OPE", 6, { eq1: 4, eq2: 0, as1: 0, as2: 4, ass1: 0 });
    const s = calcularMatrizRisco({ dimensoes: dims, perguntas: pergs, respostas, ghes });
    const eq = s.resultados.find((r) => r.grupo.chave === "OPE" && r.dimensaoId === "EQ")!;
    expect(eq.mediaScore).toBe(4);
    expect(eq.probabilidade).toBe(5);
    expect(eq.scoreRisco).toBe(15);
    expect(eq.nivelRisco).toBe("CRITICO");
    const as = s.resultados.find((r) => r.grupo.chave === "OPE" && r.dimensaoId === "AS")!;
    expect(as.mediaScore).toBe(4); // sem apoio social = exposição máxima
  });

  it("usa a prevalência quando a média esconde um subgrupo muito exposto", () => {
    // 7 pessoas sem exposição e 3 em exposição máxima: média 1,2 (P=2), prevalência 30% (P=3)
    const respostas = [
      ...gerar("OPE", 7, { eq1: 0, eq2: 4 }, "a"),
      ...gerar("OPE", 3, { eq1: 4, eq2: 0 }, "b"),
    ];
    const s = calcularMatrizRisco({ dimensoes: dims, perguntas: pergs, respostas, ghes });
    const eq = s.resultados.find((r) => r.grupo.chave === "OPE" && r.dimensaoId === "EQ")!;
    expect(eq.mediaScore).toBe(1.2);
    expect(eq.prevalenciaAlta).toBe(30);
    expect(eq.probabilidade).toBe(3);
    expect(eq.nivelRisco).toBe("MEDIO"); // 3 x 3 = 9
    expect(eq.alertas).toContain("GRUPO_POLARIZADO");
  });

  it("alerta dimensão crítica mesmo com média baixa", () => {
    const respostas = [
      ...gerar("OPE", 9, { ass1: 0 }, "a"),
      ...gerar("OPE", 1, { ass1: 2 }, "b"),
    ];
    const s = calcularMatrizRisco({ dimensoes: dims, perguntas: pergs, respostas, ghes });
    const ass = s.resultados.find((r) => r.grupo.chave === "OPE" && r.dimensaoId === "ASS")!;
    expect(ass.alertas).toContain("DIMENSAO_CRITICA_COM_RELATOS");
    expect(ass.severidade).toBe(5);
  });

  it("não deixa k ser reduzido abaixo de 5", () => {
    const respostas = gerar("OPE", 4, { eq1: 2, eq2: 2 });
    const s = calcularMatrizRisco({ dimensoes: dims, perguntas: pergs, respostas, ghes, criterios: { kMinimo: 2 } });
    expect(s.criterios.kMinimo).toBe(5);
    expect(s.resultados).toHaveLength(0);
    expect(s.agrupamento.bloqueadoTotal).toBe(true);
  });

  it("monta a matriz 5x5", () => {
    const respostas = gerar("OPE", 6, { eq1: 4, eq2: 0, as1: 0, as2: 4, ass1: 0 });
    const s = calcularMatrizRisco({ dimensoes: dims, perguntas: pergs, respostas, ghes });
    const m = matriz5x5(s.resultados);
    expect(m.flat().reduce((a, b) => a + b, 0)).toBe(s.resultados.length);
  });
});

describe("aplicarAjusteClinico", () => {
  const ghes: Ghe[] = [{ id: "OPE", nome: "Operação", paiId: null }];
  const base = calcularMatrizRisco({
    dimensoes: dims,
    perguntas: pergs,
    respostas: gerar("OPE", 6, { eq1: 1, eq2: 3 }),
    ghes,
  }).resultados[0];

  it("exige justificativa para alterar a classificação", () => {
    expect(() => aplicarAjusteClinico(base, { severidade: 5 })).toThrow(/justificativa/);
  });

  it("recalcula o nível com a severidade ajustada", () => {
    const r = aplicarAjusteClinico(base, {
      severidade: 5,
      justificativa: "Entrevistas revelaram afastamentos recentes por sobrecarga no setor.",
    });
    expect(r.severidade).toBe(5);
    expect(r.scoreRisco).toBe(r.probabilidade * 5);
    expect(r.severidadeCalculada).toBe(3);
  });
});

describe("supressão por dimensão e indicadores", () => {
  const ghes: Ghe[] = [
    { id: "A", nome: "Setor A", paiId: null },
    { id: "B", nome: "Setor B", paiId: null },
  ];
  const dimsExt: Dimensao[] = [
    ...dims,
    { id: "ISO", codigo: "ISO", nome: "Remoto/isolado", polaridade: "NEGATIVA", pesoSeveridade: 3, critica: false },
    { id: "ESG", codigo: "ESG", nome: "Esgotamento", polaridade: "NEGATIVA", pesoSeveridade: 4, critica: false, tipo: "INDICADOR_SAUDE" },
  ];
  const pergsExt: Pergunta[] = [...pergs, { id: "iso1", dimensaoId: "ISO", invertida: false }, { id: "esg1", dimensaoId: "ESG", invertida: false }];

  it("impede descobrir um grupo pequeno de uma dimensão condicional por subtração do geral", () => {
    // ISO: A tem 6 respondentes, B tem 2. Publicar A e o geral revelaria B.
    const respostas = [
      ...gerar("A", 6, { eq1: 2, eq2: 2, iso1: 1 }),
      ...gerar("B", 4, { eq1: 2, eq2: 2 }, "b1"),
      ...gerar("B", 2, { eq1: 2, eq2: 2, iso1: 4 }, "b2"),
    ];
    const s = calcularMatrizRisco({ dimensoes: dimsExt, perguntas: pergsExt, respostas, ghes });
    const iso = s.resultados.filter((r) => r.dimensaoId === "ISO");
    const publicados = iso.filter((r) => r.grupo.escopo !== "EMPRESA").reduce((t, r) => t + r.nRespondentes, 0);
    const geral = iso.find((r) => r.grupo.escopo === "EMPRESA");
    const resto = (geral?.nRespondentes ?? 0) - publicados;
    expect(resto === 0 || resto >= 5 || !geral).toBe(true);
    expect(s.suprimidosPorDimensao.some((x) => x.dimensaoId === "ISO")).toBe(true);
  });

  it("separa indicador de saúde da matriz e alerta prevalência elevada", () => {
    const respostas = gerar("A", 6, { eq1: 1, eq2: 3, esg1: 4 });
    const s = calcularMatrizRisco({ dimensoes: dimsExt, perguntas: pergsExt, respostas, ghes });
    const esg = s.resultados.find((r) => r.dimensaoId === "ESG" && r.grupo.chave === "A")!;
    expect(esg.tipo).toBe("INDICADOR_SAUDE");
    expect(esg.alertas).toContain("INDICADOR_SAUDE_ELEVADO");
    const fatores = s.resultados.filter((r) => r.tipo === "FATOR_RISCO").length;
    expect(matriz5x5(s.resultados).flat().reduce((a, b) => a + b, 0)).toBe(fatores);
  });
});
