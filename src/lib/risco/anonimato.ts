import type { Ghe, GrupoAnonimo, ResultadoAgrupamento } from "./tipos";

/**
 * Regra do anonimato (k-anonimato) aplicada à hierarquia de GHEs.
 *
 * 1. De baixo para cima: um GHE com n >= k é exibido isolado. Se tiver menos de k,
 *    seus respondentes sobem e se juntam ao GHE superior.
 * 2. O que chega à raiz sem formar grupo vira "Demais setores (agrupados)".
 * 3. Supressão complementar: se esse resíduo ficar com 0 < n < k, ele poderia ser
 *    descoberto por subtração (total da empresa menos os grupos exibidos). Nesse caso
 *    o menor grupo exibido é absorvido pelo resíduo, repetidamente, até o resíduo
 *    alcançar k.
 *
 * Garantia: a saída é uma partição disjunta dos respondentes em grupos com n >= k,
 * e o total geral só aparece se também tiver n >= k. Qualquer diferença entre
 * agregados publicados é, portanto, uma união de grupos com n >= k.
 */
export function agruparPorAnonimato(
  ghes: Ghe[],
  respondentesPorGhe: Map<string, number>,
  k: number,
): ResultadoAgrupamento {
  const porId = new Map(ghes.map((g) => [g.id, g]));
  const filhos = new Map<string, Ghe[]>();
  const raizes: Ghe[] = [];
  for (const g of ghes) {
    if (g.paiId && porId.has(g.paiId)) {
      const lista = filhos.get(g.paiId) ?? [];
      lista.push(g);
      filhos.set(g.paiId, lista);
    } else {
      raizes.push(g);
    }
  }

  // Respondentes em GHEs desconhecidos (removidos do cadastro) vão para o resíduo.
  let orfaos = 0;
  const orfaosIds: string[] = [];
  for (const [id, n] of respondentesPorGhe) {
    if (!porId.has(id) && n > 0) {
      orfaos += n;
      orfaosIds.push(id);
    }
  }

  const publicados: GrupoAnonimo[] = [];
  type Residuo = { ghes: string[]; n: number };
  const visitando = new Set<string>();

  const processar = (g: Ghe): Residuo => {
    if (visitando.has(g.id)) throw new Error(`Hierarquia de GHE com ciclo em ${g.id}`);
    visitando.add(g.id);
    const proprio = respondentesPorGhe.get(g.id) ?? 0;
    const residuo: Residuo = { ghes: proprio > 0 ? [g.id] : [], n: proprio };
    for (const f of filhos.get(g.id) ?? []) {
      const r = processar(f);
      residuo.ghes.push(...r.ghes);
      residuo.n += r.n;
    }
    visitando.delete(g.id);
    if (residuo.n >= k) {
      const isolado = residuo.ghes.length === 1 && residuo.ghes[0] === g.id;
      publicados.push({
        chave: g.id,
        escopo: isolado ? "GHE" : "AGRUPADO",
        gheId: g.id,
        rotulo: isolado ? g.nome : `${g.nome} (agrupado com subsetores)`,
        ghesIncluidos: residuo.ghes,
        nRespondentes: residuo.n,
      });
      return { ghes: [], n: 0 };
    }
    return residuo;
  };

  const residuoRaiz: Residuo = { ghes: [...orfaosIds], n: orfaos };
  for (const r of raizes) {
    const res = processar(r);
    residuoRaiz.ghes.push(...res.ghes);
    residuoRaiz.n += res.n;
  }

  // Supressão complementar
  if (residuoRaiz.n > 0 && residuoRaiz.n < k) {
    publicados.sort((a, b) => a.nRespondentes - b.nRespondentes);
    while (residuoRaiz.n < k && publicados.length > 0) {
      const menor = publicados.shift()!;
      residuoRaiz.ghes.push(...menor.ghesIncluidos);
      residuoRaiz.n += menor.nRespondentes;
    }
  }

  const grupos = [...publicados];
  if (residuoRaiz.n >= k) {
    grupos.push({
      chave: "DEMAIS_SETORES",
      escopo: "DEMAIS_SETORES",
      gheId: null,
      rotulo: "Demais setores (agrupados)",
      ghesIncluidos: residuoRaiz.ghes,
      nRespondentes: residuoRaiz.n,
    });
  }

  const total = [...respondentesPorGhe.values()].reduce((s, n) => s + n, 0);
  const bloqueadoTotal = total < k;
  const geral: GrupoAnonimo | null = bloqueadoTotal
    ? null
    : {
        chave: "EMPRESA",
        escopo: "EMPRESA",
        gheId: null,
        rotulo: "Geral empresa",
        ghesIncluidos: [...respondentesPorGhe.keys()].filter((id) => (respondentesPorGhe.get(id) ?? 0) > 0),
        nRespondentes: total,
      };

  const isolados = new Set(grupos.filter((g) => g.escopo === "GHE").map((g) => g.gheId));
  const ghesAgrupados = [...respondentesPorGhe.keys()].filter(
    (id) => (respondentesPorGhe.get(id) ?? 0) > 0 && !isolados.has(id),
  );

  return { grupos: bloqueadoTotal ? [] : grupos, geral, ghesAgrupados, bloqueadoTotal };
}
