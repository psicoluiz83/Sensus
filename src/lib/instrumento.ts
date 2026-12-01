import dados from "@/data/instrumento.json";
import type { Classe, Dimensao, Pergunta } from "@/lib/risco";

export interface DimensaoInstrumento {
  id: string;
  codigo: string;
  nome: string;
  descricao: string;
  polaridade: "NEGATIVA" | "POSITIVA";
  peso_severidade: number;
  critica: boolean;
  tipo: "FATOR_RISCO" | "INDICADOR_SAUDE";
  fator_guia_mte: string | null;
  consequencias: string[];
  rotulos_escala: string[];
  periodo_referencia: string | null;
  pergunta_filtro: string | null;
  ordem: number;
}

export interface PerguntaInstrumento {
  id: string;
  codigo: string;
  dimensao_id: string;
  ordem: number;
  texto: string;
  invertida: boolean;
}

export interface MedidaInstrumento {
  id: string;
  dimensao_id: string;
  hierarquia: "ELIMINACAO" | "ORGANIZACIONAL" | "ADMINISTRATIVA" | "INDIVIDUAL";
  titulo: string;
  descricao: string;
  indicador_eficacia: string | null;
  ordem: number;
}

export const INSTRUMENTO = dados.instrumento as {
  codigo: string;
  nome: string;
  versao: string;
  periodo_referencia: string;
  instrucoes: string;
};
export const DIMENSOES = dados.dimensoes as DimensaoInstrumento[];
export const PERGUNTAS = dados.perguntas as PerguntaInstrumento[];
export const MEDIDAS = dados.medidas as MedidaInstrumento[];

export const dimPorId = new Map(DIMENSOES.map((d) => [d.id, d]));
export const dimPorCodigo = new Map(DIMENSOES.map((d) => [d.codigo, d]));

/** Conversão para os tipos do motor de risco. */
export function dimensoesMotor(): Dimensao[] {
  return DIMENSOES.map((d) => ({
    id: d.id,
    codigo: d.codigo,
    nome: d.nome,
    polaridade: d.polaridade,
    pesoSeveridade: d.peso_severidade as Classe,
    critica: d.critica,
    tipo: d.tipo,
  }));
}

export function perguntasMotor(): Pergunta[] {
  return PERGUNTAS.map((p) => ({ id: p.id, dimensaoId: p.dimensao_id, invertida: p.invertida }));
}

export const ROTULO_HIERARQUIA: Record<MedidaInstrumento["hierarquia"], string> = {
  ELIMINACAO: "Eliminação",
  ORGANIZACIONAL: "Organizacional",
  ADMINISTRATIVA: "Administrativa",
  INDIVIDUAL: "Individual",
};

export interface AcaoLideranca {
  dimensao_id: string;
  texto: string;
  ordem: number;
}
export const ACOES_LIDERANCA = (dados as unknown as { acoes_lideranca: AcaoLideranca[] }).acoes_lideranca;
