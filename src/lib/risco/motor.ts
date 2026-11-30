import { agruparPorAnonimato } from "./anonimato";
import { classePorFaixas, nivelPorScore, resolverCriterios, validarClasse } from "./criterios";
import type {
  Alerta,
  Classe,
  CriteriosMatriz,
  Dimensao,
  EntradaMotor,
  GrupoAnonimo,
  Pergunta,
  RespostaBruta,
  ResultadoDimensao,
  SaidaMotor,
} from "./tipos";

const ESCALA_MAX = 4;

/**
 * Converte a resposta Likert (0-4) em exposição ao risco (0-4).
 * 1º passo: item invertido volta ao sentido do construto (4 - v).
 * 2º passo: dimensão de proteção (POSITIVA) vira exposição (4 - v).
 * Ex.: Apoio Social, item invertido "Sinto-me isolado(a)" respondido 4 (sempre):
 *      construto = 0 (nenhum apoio) -> exposição = 4.
 */
export function exposicaoItem(valor: number, invertida: boolean, polaridade: Dimensao["polaridade"]): number {
  if (!Number.isInteger(valor) || valor < 0 || valor > ESCALA_MAX) {
    throw new RangeError(`Resposta fora da escala 0-${ESCALA_MAX}: ${valor}`);
  }
  const construto = invertida ? ESCALA_MAX - valor : valor;
  return polaridade === "POSITIVA" ? ESCALA_MAX - construto : construto;
}

interface Respondente {
  gheId: string;
  /** dimensaoId -> escore individual de exposição */
  escores: Map<string, number>;
}

/** Escore individual por dimensão (média dos itens), exigindo cobertura mínima de itens. */
export function escoresIndividuais(
  respostas: RespostaBruta[],
  perguntas: Pergunta[],
  dimensoes: Dimensao[],
  coberturaMinima: number,
): Map<string, Respondente> {
  const pergPorId = new Map(perguntas.map((p) => [p.id, p]));
  const dimPorId = new Map(dimensoes.map((d) => [d.id, d]));
  const itensPorDim = new Map<string, number>();
  for (const p of perguntas) {
    if (dimPorId.has(p.dimensaoId)) itensPorDim.set(p.dimensaoId, (itensPorDim.get(p.dimensaoId) ?? 0) + 1);
  }

  const acumulado = new Map<string, { gheId: string; somas: Map<string, { soma: number; n: number }> }>();
  const vistos = new Set<string>();
  for (const r of respostas) {
    const p = pergPorId.get(r.perguntaId);
    const d = p && dimPorId.get(p.dimensaoId);
    if (!p || !d) continue; // item de outro instrumento ou desativado
    const chaveItem = `${r.tokenAnonimo}|${r.perguntaId}`;
    if (vistos.has(chaveItem)) continue; // duplicata defensiva
    vistos.add(chaveItem);

    let resp = acumulado.get(r.tokenAnonimo);
    if (!resp) {
      resp = { gheId: r.gheId, somas: new Map() };
      acumulado.set(r.tokenAnonimo, resp);
    } else if (resp.gheId !== r.gheId) {
      throw new Error(`Respondente anônimo associado a mais de um GHE (${r.tokenAnonimo})`);
    }
    const s = resp.somas.get(d.id) ?? { soma: 0, n: 0 };
    s.soma += exposicaoItem(r.valor, p.invertida, d.polaridade);
    s.n += 1;
    resp.somas.set(d.id, s);
  }

  const saida = new Map<string, Respondente>();
  for (const [token, { gheId, somas }] of acumulado) {
    const escores = new Map<string, number>();
    for (const [dimId, { soma, n }] of somas) {
      const total = itensPorDim.get(dimId) ?? n;
      if (n / total >= coberturaMinima) escores.set(dimId, soma / n);
    }
    if (escores.size > 0) saida.set(token, { gheId, escores });
  }
  return saida;
}

const arred = (v: number, casas = 2) => Math.round(v * 10 ** casas) / 10 ** casas;

function estatisticas(valores: number[]) {
  const n = valores.length;
  const media = valores.reduce((s, v) => s + v, 0) / n;
  const variancia = n > 1 ? valores.reduce((s, v) => s + (v - media) ** 2, 0) / (n - 1) : 0;
  return { n, media, desvio: Math.sqrt(variancia) };
}

/** Classificação de um grupo em uma dimensão. Exportada para testes e simulações. */
export function classificarDimensao(
  valores: number[],
  dimensao: Dimensao,
  grupo: GrupoAnonimo,
  c: CriteriosMatriz,
  totalColaboradores?: number,
): ResultadoDimensao {
  const { n, media, desvio } = estatisticas(valores);
  const prevalenciaAlta = (100 * valores.filter((v) => v >= c.limiarExposicaoAlta).length) / n;
  const prevalenciaRelato = (100 * valores.filter((v) => v >= 1).length) / n;

  const pMedia = classePorFaixas(media, c.faixasProbabilidadeMedia);
  const pPrev = classePorFaixas(prevalenciaAlta, c.faixasPrevalenciaPct);
  const probabilidade = Math.max(pMedia, pPrev) as Classe;
  const severidade = validarClasse(dimensao.pesoSeveridade, `Severidade de ${dimensao.codigo}`);
  const score = probabilidade * severidade;
  const nivel = nivelPorScore(score, c);

  const alertas: Alerta[] = [];
  if (dimensao.critica && prevalenciaRelato >= c.alertaDimensaoCriticaPct) alertas.push("DIMENSAO_CRITICA_COM_RELATOS");
  if (desvio > c.limiarDispersao) alertas.push("GRUPO_POLARIZADO");
  // Adesão é do grupo (quem respondeu o questionário), não da dimensão: dimensões condicionais
  // como trabalho remoto têm menos respondentes por desenho e não indicam baixa adesão.
  const adesaoPct = totalColaboradores && totalColaboradores > 0 ? arred((100 * grupo.nRespondentes) / totalColaboradores, 1) : null;
  if (adesaoPct !== null && adesaoPct < c.adesaoMinimaPct) alertas.push("BAIXA_ADESAO");
  if (grupo.escopo === "AGRUPADO" || grupo.escopo === "DEMAIS_SETORES") alertas.push("RESULTADO_AGRUPADO");
  const tipo = dimensao.tipo ?? "FATOR_RISCO";
  if (tipo === "INDICADOR_SAUDE" && prevalenciaAlta >= c.alertaIndicadorSaudePct) alertas.push("INDICADOR_SAUDE_ELEVADO");

  return {
    grupo,
    dimensaoId: dimensao.id,
    tipo,
    nRespondentes: n,
    mediaScore: arred(media),
    prevalenciaAlta: arred(prevalenciaAlta),
    prevalenciaRelato: arred(prevalenciaRelato),
    desvioPadrao: arred(desvio),
    probabilidadeCalculada: probabilidade,
    severidadeCalculada: severidade,
    probabilidade,
    severidade,
    scoreRisco: score,
    nivelRiscoCalculado: nivel,
    nivelRisco: nivel,
    alertas,
    adesaoPct,
  };
}

/**
 * Motor principal: respostas brutas -> matriz de risco por grupo anônimo e dimensão.
 * Deve rodar apenas no servidor (service role). O resultado é o que vai para
 * avaliacoes_risco_consolidadas; nada abaixo de k sai daqui.
 */
export function calcularMatrizRisco(entrada: EntradaMotor): SaidaMotor {
  const c = resolverCriterios(entrada.criterios);
  const respondentes = escoresIndividuais(entrada.respostas, entrada.perguntas, entrada.dimensoes, c.coberturaMinimaItens);

  const porGhe = new Map<string, number>();
  for (const r of respondentes.values()) porGhe.set(r.gheId, (porGhe.get(r.gheId) ?? 0) + 1);

  const agrupamento = agruparPorAnonimato(entrada.ghes, porGhe, c.kMinimo);
  const gruposAlvo = [...agrupamento.grupos, ...(agrupamento.geral ? [agrupamento.geral] : [])];
  const gheTotal = new Map(entrada.ghes.map((g) => [g.id, g.totalColaboradoresAtivos ?? 0]));

  const membrosPorGrupo = gruposAlvo.map((g) => {
    const membros = new Set(g.ghesIncluidos);
    return { grupo: g, respondentes: [...respondentes.values()].filter((r) => membros.has(r.gheId)) };
  });

  const resultados: ResultadoDimensao[] = [];
  const suprimidosPorDimensao: SaidaMotor["suprimidosPorDimensao"] = [];

  for (const d of entrada.dimensoes) {
    // Valores por grupo da partição (sem o geral)
    const linhas = membrosPorGrupo
      .filter((m) => m.grupo.escopo !== "EMPRESA")
      .map((m) => ({ ...m, valores: m.respondentes.map((r) => r.escores.get(d.id)).filter((v): v is number => v !== undefined) }));
    const totalDim = linhas.reduce((s, l) => s + l.valores.length, 0);

    // Grupos com menos de k nesta dimensão (ex.: dimensão condicional ou itens pulados)
    const publicaveis = linhas.filter((l) => {
      if (l.valores.length >= c.kMinimo) return true;
      if (l.valores.length > 0) suprimidosPorDimensao.push({ chaveGrupo: l.grupo.chave, dimensaoId: d.id, motivo: "MENOS_DE_K" });
      return false;
    });

    // Supressão complementar na dimensão: o que fica de fora (total - publicados) precisa ser 0 ou >= k,
    // senão seria descoberto por subtração a partir do geral.
    const geralPublicavel = agrupamento.geral !== null && totalDim >= c.kMinimo;
    if (geralPublicavel) {
      publicaveis.sort((a, b) => a.valores.length - b.valores.length);
      let resto = totalDim - publicaveis.reduce((s, l) => s + l.valores.length, 0);
      while (resto > 0 && resto < c.kMinimo && publicaveis.length > 0) {
        const menor = publicaveis.shift()!;
        resto += menor.valores.length;
        suprimidosPorDimensao.push({ chaveGrupo: menor.grupo.chave, dimensaoId: d.id, motivo: "SUPRESSAO_COMPLEMENTAR" });
      }
    }

    for (const l of publicaveis) {
      const totalColab = l.grupo.ghesIncluidos.reduce((s, id) => s + (gheTotal.get(id) ?? 0), 0);
      resultados.push(classificarDimensao(l.valores, d, l.grupo, c, totalColab || undefined));
    }
    if (geralPublicavel) {
      const geral = membrosPorGrupo.find((m) => m.grupo.escopo === "EMPRESA")!;
      const valores = geral.respondentes.map((r) => r.escores.get(d.id)).filter((v): v is number => v !== undefined);
      const totalColab = entrada.ghes.reduce((s, g) => s + (g.totalColaboradoresAtivos ?? 0), 0);
      resultados.push(classificarDimensao(valores, d, geral.grupo, c, totalColab || undefined));
    }
  }

  return { agrupamento, resultados, suprimidosPorDimensao, criterios: c };
}

/**
 * Ajuste clínico do psicólogo após análise qualitativa. Recalcula o nível e exige
 * justificativa (mesma regra do banco: mínimo de 20 caracteres).
 */
export function aplicarAjusteClinico(
  r: ResultadoDimensao,
  ajuste: { probabilidade?: number; severidade?: number; justificativa?: string },
  criterios?: Partial<CriteriosMatriz>,
): ResultadoDimensao {
  const c = resolverCriterios(criterios);
  const probabilidade = validarClasse(ajuste.probabilidade ?? r.probabilidadeCalculada, "Probabilidade");
  const severidade = validarClasse(ajuste.severidade ?? r.severidadeCalculada, "Severidade");
  const mudou = probabilidade !== r.probabilidadeCalculada || severidade !== r.severidadeCalculada;
  if (mudou && (ajuste.justificativa ?? "").trim().length < 20) {
    throw new Error("Ajuste de probabilidade ou severidade exige justificativa técnica (mínimo de 20 caracteres)");
  }
  const scoreRisco = probabilidade * severidade;
  return { ...r, probabilidade, severidade, scoreRisco, nivelRisco: nivelPorScore(scoreRisco, c) };
}

/** Contagem por célula da matriz 5x5 (mapa de calor do dashboard). Só fatores de risco entram. */
export function matriz5x5(resultados: ResultadoDimensao[]): number[][] {
  const m = Array.from({ length: 5 }, () => Array<number>(5).fill(0));
  for (const r of resultados) if (r.tipo === "FATOR_RISCO") m[r.probabilidade - 1][r.severidade - 1] += 1;
  return m; // m[probabilidade-1][severidade-1]
}
