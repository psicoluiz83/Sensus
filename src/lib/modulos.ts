/** Tipos, rótulos e cálculos dos módulos complementares (denúncias, custos, capacitação, retorno, selo). */

export type CategoriaDenuncia = "ASSEDIO_MORAL" | "ASSEDIO_SEXUAL" | "DISCRIMINACAO" | "VIOLENCIA" | "CONDUTA_LIDERANCA" | "OUTRO";
export type StatusDenuncia = "RECEBIDA" | "EM_APURACAO" | "CONCLUIDA_PROCEDENTE" | "CONCLUIDA_IMPROCEDENTE" | "ARQUIVADA";

export const CATEGORIA_DENUNCIA: Record<CategoriaDenuncia, string> = {
  ASSEDIO_MORAL: "Assédio moral",
  ASSEDIO_SEXUAL: "Assédio sexual",
  DISCRIMINACAO: "Discriminação",
  VIOLENCIA: "Violência ou ameaça",
  CONDUTA_LIDERANCA: "Conduta abusiva de liderança",
  OUTRO: "Outro",
};
export const STATUS_DENUNCIA: Record<StatusDenuncia, string> = {
  RECEBIDA: "Recebida",
  EM_APURACAO: "Em apuração",
  CONCLUIDA_PROCEDENTE: "Concluída: procedente",
  CONCLUIDA_IMPROCEDENTE: "Concluída: improcedente",
  ARQUIVADA: "Arquivada",
};

export interface MensagemDenuncia { autor: "DENUNCIANTE" | "APURACAO"; texto: string; data: string }
export interface Denuncia {
  id: string;
  protocolo: string;
  categoria: CategoriaDenuncia;
  relato: string;
  local_setor: string | null;
  quando_ocorreu: string | null;
  envolvidos: string | null;
  testemunhas: string | null;
  contato: string | null;
  status: StatusDenuncia;
  prazo_resposta: string;
  conclusao: string | null;
  medidas_adotadas: string | null;
  created_at: string;
  mensagens: MensagemDenuncia[];
  empresa?: string;
}
export interface IndicadorDenuncia { categoria: CategoriaDenuncia; status: StatusDenuncia; total: number; vencidas: number }

export type Especie = "ATESTADO" | "B31" | "B91";
export type GrupoCid = "F" | "M" | "OUTROS";
export const ESPECIE: Record<Especie, string> = {
  ATESTADO: "Atestado (até 15 dias)",
  B31: "B31 · auxílio por incapacidade previdenciário",
  B91: "B91 · auxílio por incapacidade acidentário",
};
export const GRUPO_CID: Record<GrupoCid, string> = {
  F: "Transtornos mentais (CID F)",
  M: "Osteomusculares (CID M)",
  OUTROS: "Outros grupos",
};
export interface Afastamento { id: string; competencia: string; especie: Especie; grupo_cid: GrupoCid; quantidade: number; dias: number }
export interface ParamCusto { folha_mensal: number | null; rat_aliquota: number | null; fap: number | null; custo_dia_afastamento: number | null }

export interface ResumoCusto {
  dias: number;
  diasF: number;
  casos: number;
  casosF: number;
  custoDireto: number | null;
  custoF: number | null;
  ratAjustado: number | null;
  contribuicaoAnual: number | null;
  economiaFap01: number | null;
  b91F: number;
  porMes: { mes: string; F: number; M: number; OUTROS: number }[];
}

/** Estimativas simples e transparentes (os parâmetros ficam à vista do usuário). */
export function resumirCusto(lista: Afastamento[], p: ParamCusto): ResumoCusto {
  const dias = lista.reduce((s, a) => s + a.dias, 0);
  const diasF = lista.filter((a) => a.grupo_cid === "F").reduce((s, a) => s + a.dias, 0);
  const casos = lista.reduce((s, a) => s + a.quantidade, 0);
  const casosF = lista.filter((a) => a.grupo_cid === "F").reduce((s, a) => s + a.quantidade, 0);
  const custoDia = p.custo_dia_afastamento ?? null;
  const ratAjustado = p.rat_aliquota && p.fap ? p.rat_aliquota * p.fap : null;
  // 13 folhas no ano (12 mais o 13º salário); base aproximada da contribuição RAT/SAT
  const contribuicaoAnual = ratAjustado !== null && p.folha_mensal ? (p.folha_mensal * 13 * ratAjustado) / 100 : null;
  const economiaFap01 = p.rat_aliquota && p.folha_mensal ? (p.folha_mensal * 13 * p.rat_aliquota * 0.1) / 100 : null;
  const meses = new Map<string, { F: number; M: number; OUTROS: number }>();
  for (const a of lista) {
    const m = a.competencia.slice(0, 7);
    if (!meses.has(m)) meses.set(m, { F: 0, M: 0, OUTROS: 0 });
    meses.get(m)![a.grupo_cid] += a.dias;
  }
  return {
    dias, diasF, casos, casosF,
    custoDireto: custoDia !== null ? dias * custoDia : null,
    custoF: custoDia !== null ? diasF * custoDia : null,
    ratAjustado, contribuicaoAnual, economiaFap01,
    b91F: lista.filter((a) => a.grupo_cid === "F" && a.especie === "B91").reduce((s, a) => s + a.quantidade, 0),
    porMes: [...meses.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([mes, v]) => ({ mes, ...v })),
  };
}

export const moeda = (v: number | null | undefined) =>
  v === null || v === undefined ? "—" : v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

export interface Capacitacao { id: string; curso: string; nome_participante: string; setor: string | null; nota: number; concluido_em: string; codigo_certificado: string }

export type StatusRetorno = "PLANEJADO" | "EM_ACOMPANHAMENTO" | "CONCLUIDO";
export const STATUS_RETORNO: Record<StatusRetorno, string> = { PLANEJADO: "Planejado", EM_ACOMPANHAMENTO: "Em acompanhamento", CONCLUIDO: "Concluído" };
export interface Retorno {
  id: string;
  nome_colaborador: string;
  setor: string | null;
  data_afastamento?: string | null;
  data_retorno: string;
  adaptacoes: string | null;
  observacoes_clinicas?: string | null;
  acompanhamentos?: { data: string; resumo: string }[];
  proximo_contato: string | null;
  status: StatusRetorno;
}

export interface CriteriosSelo {
  inventario_vigente: boolean;
  acoes: number;
  acoes_concluidas: number;
  eficacia_aferida: number;
  registros_participacao: number;
  capacitacoes: number;
  canal_escuta: boolean;
  pontuacao: number;
  apto: boolean;
}
export interface Selo { codigo: string; ano: number; pontuacao: number; emitido_em: string; valido_ate: string }

/** Mesma regra da função criterios_selo do banco, para a demonstração. */
export function calcularCriteriosSelo(c: Omit<CriteriosSelo, "pontuacao" | "apto">): CriteriosSelo {
  const pontuacao =
    (c.inventario_vigente ? 30 : 0) + (c.acoes > 0 ? 15 : 0) + (c.acoes > 0 && c.acoes_concluidas * 2 >= c.acoes ? 15 : 0) +
    (c.eficacia_aferida > 0 ? 15 : 0) + (c.registros_participacao >= 2 ? 10 : 0) + (c.capacitacoes >= 1 ? 10 : 0) + (c.canal_escuta ? 5 : 0);
  return { ...c, pontuacao, apto: c.inventario_vigente && pontuacao >= 70 };
}

export const LINHAS_SELO: { chave: keyof CriteriosSelo; rotulo: string; pts: number; ok: (c: CriteriosSelo) => boolean; detalhe: (c: CriteriosSelo) => string }[] = [
  { chave: "inventario_vigente", rotulo: "Inventário de riscos assinado e dentro do prazo de revisão", pts: 30, ok: (c) => c.inventario_vigente, detalhe: (c) => (c.inventario_vigente ? "Vigente" : "Obrigatório para o selo") },
  { chave: "acoes", rotulo: "Plano de ação com ações cadastradas", pts: 15, ok: (c) => c.acoes > 0, detalhe: (c) => `${c.acoes} ações` },
  { chave: "acoes_concluidas", rotulo: "Metade ou mais das ações concluídas", pts: 15, ok: (c) => c.acoes > 0 && c.acoes_concluidas * 2 >= c.acoes, detalhe: (c) => `${c.acoes_concluidas} de ${c.acoes}` },
  { chave: "eficacia_aferida", rotulo: "Eficácia aferida em pelo menos uma ação", pts: 15, ok: (c) => c.eficacia_aferida > 0, detalhe: (c) => `${c.eficacia_aferida} aferições` },
  { chave: "registros_participacao", rotulo: "Dois ou mais registros de participação no último ano", pts: 10, ok: (c) => c.registros_participacao >= 2, detalhe: (c) => `${c.registros_participacao} registros` },
  { chave: "capacitacoes", rotulo: "Capacitação concluída no último ano", pts: 10, ok: (c) => c.capacitacoes >= 1, detalhe: (c) => `${c.capacitacoes} certificados` },
  { chave: "canal_escuta", rotulo: "Canal de escuta psicológica ativo", pts: 5, ok: (c) => c.canal_escuta, detalhe: (c) => (c.canal_escuta ? "Ativo" : "Inativo") },
];
