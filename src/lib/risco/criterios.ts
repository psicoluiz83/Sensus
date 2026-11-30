import type { Classe, CriteriosMatriz, NivelRisco } from "./tipos";

/**
 * Critérios padrão da matriz 5x5 (espelham parametros_globais.matriz_risco no banco).
 *
 * Probabilidade: maior classe entre a média do grupo e a prevalência de pessoas em
 * exposição alta. Usar o maior valor é uma escolha conservadora (princípio da
 * precaução do GRO): um grupo com média moderada, mas com uma parcela relevante de
 * pessoas muito expostas, não deve ser classificado pela média apenas.
 *
 * Nível (P x S): 1-4 BAIXO | 5-9 MEDIO | 10-14 ALTO | 15-25 CRITICO.
 */
export const CRITERIOS_PADRAO: CriteriosMatriz = {
  faixasProbabilidadeMedia: [0.8, 1.6, 2.4, 3.2],
  faixasPrevalenciaPct: [10, 25, 40, 60],
  limiarExposicaoAlta: 3.0,
  limitesNivel: { BAIXO: 4, MEDIO: 9, ALTO: 14 },
  coberturaMinimaItens: 0.5,
  alertaDimensaoCriticaPct: 5,
  alertaIndicadorSaudePct: 25,
  limiarDispersao: 1.2,
  adesaoMinimaPct: 50,
  kMinimo: 5,
};

export const K_ABSOLUTO = 5;

export function resolverCriterios(parcial?: Partial<CriteriosMatriz>): CriteriosMatriz {
  const c = { ...CRITERIOS_PADRAO, ...parcial };
  // O limite de anonimato pode ser elevado, nunca reduzido abaixo de 5.
  c.kMinimo = Math.max(K_ABSOLUTO, Math.floor(c.kMinimo));
  return c;
}

/** Classe 1 a 5 conforme quantos cortes o valor alcança. */
export function classePorFaixas(valor: number, cortes: readonly number[]): Classe {
  const atingidos = cortes.filter((c) => valor >= c).length;
  return Math.min(5, Math.max(1, 1 + atingidos)) as Classe;
}

export function nivelPorScore(score: number, c: CriteriosMatriz): NivelRisco {
  if (score <= c.limitesNivel.BAIXO) return "BAIXO";
  if (score <= c.limitesNivel.MEDIO) return "MEDIO";
  if (score <= c.limitesNivel.ALTO) return "ALTO";
  return "CRITICO";
}

export function validarClasse(v: number, campo: string): Classe {
  if (!Number.isInteger(v) || v < 1 || v > 5) {
    throw new RangeError(`${campo} deve ser inteiro entre 1 e 5 (recebido ${v})`);
  }
  return v as Classe;
}
