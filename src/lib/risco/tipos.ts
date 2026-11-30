/**
 * Tipos do motor de risco psicossocial do Sensus.
 * Convenção central: depois do tratamento, todo escore é de EXPOSIÇÃO,
 * de 0 (sem exposição) a 4 (exposição máxima), qualquer que seja a dimensão.
 */

export type Polaridade = "NEGATIVA" | "POSITIVA";
export type NivelRisco = "BAIXO" | "MEDIO" | "ALTO" | "CRITICO";
export type Escopo = "GHE" | "AGRUPADO" | "DEMAIS_SETORES" | "EMPRESA";
export type Classe = 1 | 2 | 3 | 4 | 5;
/** FATOR_RISCO entra na matriz e no inventário. INDICADOR_SAUDE (ex.: esgotamento) só informa a análise clínica. */
export type TipoDimensao = "FATOR_RISCO" | "INDICADOR_SAUDE";

export interface Dimensao {
  id: string;
  codigo: string;
  nome: string;
  /** NEGATIVA: escore alto = mais risco. POSITIVA: fator de proteção (escore alto = menos risco). */
  polaridade: Polaridade;
  /** Severidade-base (1 a 5) parametrizada pelo Super Admin e revisável pelo psicólogo. */
  pesoSeveridade: Classe;
  /** Assédio, violência e afins: qualquer relato relevante gera alerta próprio. */
  critica: boolean;
  /** Padrão: FATOR_RISCO. */
  tipo?: TipoDimensao;
}

export interface Pergunta {
  id: string;
  dimensaoId: string;
  /** Item redigido no sentido oposto ao do construto da dimensão. */
  invertida: boolean;
}

export interface RespostaBruta {
  tokenAnonimo: string;
  gheId: string;
  perguntaId: string;
  /** Escala Likert 0 a 4. */
  valor: number;
}

export interface Ghe {
  id: string;
  nome: string;
  paiId: string | null;
  totalColaboradoresAtivos?: number;
}

export interface CriteriosMatriz {
  /** Cortes da média de exposição (0-4) que definem a probabilidade 2, 3, 4 e 5. */
  faixasProbabilidadeMedia: [number, number, number, number];
  /** Cortes da prevalência (% de respondentes em exposição alta) para probabilidade 2 a 5. */
  faixasPrevalenciaPct: [number, number, number, number];
  /** Escore individual a partir do qual o respondente é contado como em exposição alta. */
  limiarExposicaoAlta: number;
  /** Limites superiores do produto P x S para BAIXO, MEDIO e ALTO (acima disso: CRITICO). */
  limitesNivel: { BAIXO: number; MEDIO: number; ALTO: number };
  /** Fração mínima de itens respondidos para o respondente contar na dimensão. */
  coberturaMinimaItens: number;
  /** % de respondentes com algum relato (escore >= 1) que dispara alerta em dimensão crítica. */
  alertaDimensaoCriticaPct: number;
  /** % de respondentes em exposição alta num indicador de saúde que dispara alerta. */
  alertaIndicadorSaudePct: number;
  /** Desvio-padrão acima do qual o grupo é sinalizado como polarizado. */
  limiarDispersao: number;
  /** Adesão (%) abaixo da qual o resultado é sinalizado como pouco representativo. */
  adesaoMinimaPct: number;
  /** k-anonimato: mínimo de respondentes por grupo exibido. Nunca inferior a 5. */
  kMinimo: number;
}

export interface GrupoAnonimo {
  /** Identificador estável do grupo (id do GHE de referência, "DEMAIS_SETORES" ou "EMPRESA"). */
  chave: string;
  escopo: Escopo;
  /** GHE de referência (null para DEMAIS_SETORES e EMPRESA). */
  gheId: string | null;
  rotulo: string;
  ghesIncluidos: string[];
  nRespondentes: number;
}

export interface ResultadoAgrupamento {
  /** Partição dos respondentes em grupos disjuntos, todos com n >= k. */
  grupos: GrupoAnonimo[];
  /** Total geral da empresa (presente só se o total >= k). */
  geral: GrupoAnonimo | null;
  /** GHEs cujos dados foram absorvidos por outro grupo (não aparecem isolados). */
  ghesAgrupados: string[];
  /** true quando nem o total da empresa alcança k: nada pode ser exibido. */
  bloqueadoTotal: boolean;
}

export type Alerta =
  | "DIMENSAO_CRITICA_COM_RELATOS"
  | "GRUPO_POLARIZADO"
  | "BAIXA_ADESAO"
  | "RESULTADO_AGRUPADO"
  | "INDICADOR_SAUDE_ELEVADO";

export interface ResultadoDimensao {
  grupo: GrupoAnonimo;
  dimensaoId: string;
  tipo: TipoDimensao;
  nRespondentes: number;
  /** Média de exposição 0-4, duas casas. */
  mediaScore: number;
  /** % de respondentes com escore individual >= limiar de exposição alta. */
  prevalenciaAlta: number;
  /** % de respondentes com algum relato (escore >= 1). */
  prevalenciaRelato: number;
  desvioPadrao: number;
  probabilidadeCalculada: Classe;
  severidadeCalculada: Classe;
  probabilidade: Classe;
  severidade: Classe;
  scoreRisco: number;
  nivelRiscoCalculado: NivelRisco;
  nivelRisco: NivelRisco;
  alertas: Alerta[];
  adesaoPct: number | null;
}

export interface EntradaMotor {
  dimensoes: Dimensao[];
  perguntas: Pergunta[];
  respostas: RespostaBruta[];
  ghes: Ghe[];
  criterios?: Partial<CriteriosMatriz>;
}

export interface SaidaMotor {
  agrupamento: ResultadoAgrupamento;
  resultados: ResultadoDimensao[];
  /** Linhas (grupo x dimensão) omitidas por supressão complementar na própria dimensão. */
  suprimidosPorDimensao: { chaveGrupo: string; dimensaoId: string; motivo: "MENOS_DE_K" | "SUPRESSAO_COMPLEMENTAR" }[];
  criterios: CriteriosMatriz;
}
