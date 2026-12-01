"use client";

import { useCallback, useEffect, useState } from "react";
import { dimPorId } from "@/lib/instrumento";
import type { Classe, Escopo, NivelRisco, ResultadoDimensao, TipoDimensao } from "@/lib/risco";

export interface Tenant {
  id: string;
  razao_social: string;
  nome_fantasia: string | null;
  cnpj: string;
  cnae: string;
  grau_risco: number;
  plano_id: string | null;
  plano_ativo: boolean;
  clinica_parceira_id: string | null;
  k_minimo: number;
  codigo_acolhimento: string;
  canal_denuncia_operador: "CLINICA" | "EMPRESA";
}
export interface Clinica { id: string; razao_social: string; nome_fantasia: string | null; cnpj: string; ativa: boolean }
export interface Ghe {
  id: string;
  tenant_id: string;
  ghe_pai_id: string | null;
  nome_setor: string;
  descricao_atividades: string | null;
  descricao_processos_ambientes: string | null;
  medidas_prevencao_existentes: string | null;
  total_colaboradores_ativos: number;
  ativo: boolean;
}
export interface Campanha {
  id: string;
  tenant_id: string;
  titulo: string;
  instrumento_base: string;
  data_inicio: string;
  data_fim: string;
  status: "RASCUNHO" | "EM_COLETA" | "COLETA_ENCERRADA" | "EM_ANALISE_CLINICA" | "VALIDADO_E_ASSINADO" | "CANCELADA";
  tipo: "COMPLETA" | "PULSO" | "EFICACIA";
  dimensoes: string[] | null;
  ghes_alvo: string[] | null;
  plano_acao_id: string | null;
  created_at: string;
}
export interface AvaliacaoLinha {
  id: string;
  tenant_id: string;
  campanha_id: string;
  escopo: Escopo;
  ghe_id: string | null;
  ghes_incluidos: string[];
  rotulo_grupo: string;
  dimensao_id: string;
  n_respondentes: number;
  media_score: number;
  prevalencia_alta: number;
  probabilidade_calculada: number;
  severidade_calculada: number;
  probabilidade: number;
  severidade: number;
  nivel_risco_calculado: NivelRisco;
  nivel_risco: NivelRisco;
  alertas: string[];
  justificativa_ajuste: string | null;
  parecer_psicologo: string | null;
  revisado_em: string | null;
}
export interface PlanoAcao {
  id: string;
  tenant_id: string;
  avaliacao_risco_id: string;
  o_que_fazer: string;
  por_que: string;
  onde: string | null;
  quem_responsavel: string;
  quando_prazo: string;
  como_executar: string;
  status: "PENDENTE" | "EM_ANDAMENTO" | "CONCLUIDO";
  url_evidencia_storage: string | null;
  concluido_em: string | null;
  hierarquia: string | null;
  indicador_eficacia: string | null;
  dimensao_id: string | null;
  linha_base: number | null;
  pulso_campanha_id: string | null;
  resultado_afericao_media: number | null;
  eficacia: "PENDENTE" | "EFICAZ" | "PARCIAL" | "INEFICAZ";
  afericao_em: string | null;
}
export interface Inventario {
  id: string;
  tenant_id: string;
  campanha_id: string;
  versao: number;
  status: "EM_ANALISE_CLINICA" | "VALIDADO_E_ASSINADO" | "REVOGADO";
  parecer_geral: string | null;
  metodologia: string | null;
  criterios_avaliacao: string | null;
  nome_assinante: string | null;
  crp_assinatura: string | null;
  hash_documento: string | null;
  storage_path_pdf: string | null;
  assinado_em: string | null;
  revisar_ate: string | null;
}

/** Converte a linha gravada no banco no formato usado pelos componentes de gráfico. */
export function paraResultado(a: AvaliacaoLinha): ResultadoDimensao {
  const d = dimPorId.get(a.dimensao_id);
  return {
    grupo: {
      chave: a.ghe_id ?? a.escopo,
      escopo: a.escopo,
      gheId: a.ghe_id,
      rotulo: a.rotulo_grupo,
      ghesIncluidos: a.ghes_incluidos,
      nRespondentes: a.n_respondentes,
    },
    dimensaoId: a.dimensao_id,
    tipo: (d?.tipo ?? "FATOR_RISCO") as TipoDimensao,
    nRespondentes: a.n_respondentes,
    mediaScore: Number(a.media_score),
    prevalenciaAlta: Number(a.prevalencia_alta),
    prevalenciaRelato: 0,
    desvioPadrao: 0,
    probabilidadeCalculada: a.probabilidade_calculada as Classe,
    severidadeCalculada: a.severidade_calculada as Classe,
    probabilidade: a.probabilidade as Classe,
    severidade: a.severidade as Classe,
    scoreRisco: a.probabilidade * a.severidade,
    nivelRiscoCalculado: a.nivel_risco_calculado,
    nivelRisco: a.nivel_risco,
    alertas: a.alertas as ResultadoDimensao["alertas"],
    adesaoPct: null,
  };
}

/** Carregamento simples com recarga manual. */
export function useCarga<T>(f: () => Promise<T>, deps: unknown[]) {
  const [dados, setDados] = useState<T | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);
  const recarregar = useCallback(async () => {
    setCarregando(true);
    try {
      setDados(await f());
      setErro(null);
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setCarregando(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => {
    recarregar();
  }, [recarregar]);
  return { dados, erro, carregando, recarregar };
}

/** Lança o erro do Supabase, se houver, e devolve os dados. */
export function ok<T>(r: { data: T | null; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message);
  return r.data as T;
}

export const STATUS_CAMPANHA: Record<Campanha["status"], string> = {
  RASCUNHO: "Rascunho",
  EM_COLETA: "Em coleta",
  COLETA_ENCERRADA: "Coleta encerrada",
  EM_ANALISE_CLINICA: "Em análise clínica",
  VALIDADO_E_ASSINADO: "Validado e assinado",
  CANCELADA: "Cancelada",
};

export const TIPO_CAMPANHA: Record<Campanha["tipo"], string> = {
  COMPLETA: "Avaliação completa",
  PULSO: "Pulso",
  EFICACIA: "Aferição de eficácia",
};

export const hoje = () => new Date().toISOString().slice(0, 10);
export const somarDias = (dias: number, base = new Date()) => {
  const d = new Date(base);
  d.setDate(d.getDate() + dias);
  return d.toISOString().slice(0, 10);
};
export const dataBR = (s: string | null | undefined) => (s ? new Date(s.length === 10 ? `${s}T12:00` : s).toLocaleDateString("pt-BR") : "");

export const ENTRADA = "w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm";

/** Endereço do site, resolvido depois da hidratação (evita diferença entre servidor e navegador). */
export function useOrigem(padrao = "https://sensus.sagitas.com.br") {
  const [o, setO] = useState(padrao);
  useEffect(() => setO(window.location.origin), []);
  return o;
}
