"use client";

/** Acesso ao banco para os módulos complementares (sistema real). */
import type { criarClienteNavegador } from "@/lib/supabase/client";
import { ok } from "@/lib/dados";
import type { Afastamento, Capacitacao, CriteriosSelo, Denuncia, IndicadorDenuncia, ParamCusto, Retorno, Selo } from "@/lib/modulos";

type SB = ReturnType<typeof criarClienteNavegador>;
const erro = (r: { error: { message: string } | null }) => {
  if (r.error) throw new Error(r.error.message);
};

export async function carregarDenuncias(sb: SB): Promise<Denuncia[]> {
  const [d, m, t] = await Promise.all([
    sb.from("denuncias").select("id, tenant_id, protocolo, categoria, relato, local_setor, quando_ocorreu, envolvidos, testemunhas, contato, status, prazo_resposta, conclusao, medidas_adotadas, created_at").order("created_at", { ascending: false }),
    sb.from("denuncia_mensagens").select("denuncia_id, autor, texto, created_at").order("created_at"),
    sb.from("tenants").select("id, razao_social, nome_fantasia"),
  ]);
  const msgs = ok(m) as { denuncia_id: string; autor: "DENUNCIANTE" | "APURACAO"; texto: string; created_at: string }[];
  const nomes = new Map((ok(t) as { id: string; razao_social: string; nome_fantasia: string | null }[]).map((x) => [x.id, x.nome_fantasia ?? x.razao_social]));
  return (ok(d) as (Omit<Denuncia, "mensagens"> & { tenant_id: string })[]).map((x) => ({
    ...x,
    empresa: nomes.get(x.tenant_id),
    mensagens: msgs.filter((y) => y.denuncia_id === x.id).map((y) => ({ autor: y.autor, texto: y.texto, data: y.created_at })),
  }));
}
export const responderDenuncia = async (sb: SB, id: string, texto: string) => erro(await sb.rpc("responder_denuncia", { p_denuncia: id, p_texto: texto }));
export const atualizarDenuncia = async (sb: SB, id: string, patch: Partial<Denuncia>) => {
  const { status, conclusao, medidas_adotadas, prazo_resposta } = patch;
  erro(await sb.from("denuncias").update({ status, conclusao, medidas_adotadas, prazo_resposta }).eq("id", id));
};
export async function indicadoresDenuncias(sb: SB, tenant: string): Promise<IndicadorDenuncia[]> {
  return ((ok(await sb.rpc("indicadores_denuncias", { p_tenant: tenant })) as IndicadorDenuncia[]) ?? []).map((i) => ({ ...i, total: Number(i.total), vencidas: Number(i.vencidas) }));
}

export async function carregarCustos(sb: SB, tenant: string): Promise<{ afastamentos: Afastamento[]; params: ParamCusto }> {
  const [a, p] = await Promise.all([
    sb.from("afastamentos").select("id, competencia, especie, grupo_cid, quantidade, dias").eq("tenant_id", tenant).order("competencia"),
    sb.from("parametros_custo").select("folha_mensal, rat_aliquota, fap, custo_dia_afastamento").eq("tenant_id", tenant).maybeSingle(),
  ]);
  const pr = (ok(p) as ParamCusto | null) ?? { folha_mensal: null, rat_aliquota: null, fap: null, custo_dia_afastamento: null };
  const n = (v: unknown) => (v === null || v === undefined ? null : Number(v));
  return { afastamentos: ok(a) as Afastamento[], params: { folha_mensal: n(pr.folha_mensal), rat_aliquota: n(pr.rat_aliquota), fap: n(pr.fap), custo_dia_afastamento: n(pr.custo_dia_afastamento) } };
}
export const salvarParamCusto = async (sb: SB, tenant: string, p: ParamCusto) =>
  erro(await sb.from("parametros_custo").upsert({ tenant_id: tenant, ...p, atualizado_em: new Date().toISOString() }));
export const incluirAfastamento = async (sb: SB, tenant: string, a: Omit<Afastamento, "id">) => erro(await sb.from("afastamentos").insert({ tenant_id: tenant, ...a }));
export const removerAfastamento = async (sb: SB, id: string) => erro(await sb.from("afastamentos").delete().eq("id", id));

export async function carregarCapacitacoes(sb: SB, tenant?: string): Promise<Capacitacao[]> {
  let q = sb.from("capacitacoes").select("*").order("concluido_em", { ascending: false });
  if (tenant) q = q.eq("tenant_id", tenant);
  return ok(await q) as Capacitacao[];
}

export async function carregarRetornosClinica(sb: SB): Promise<(Retorno & { tenant_id: string })[]> {
  return ok(await sb.from("planos_retorno").select("*").order("data_retorno", { ascending: false })) as (Retorno & { tenant_id: string })[];
}
export async function carregarRetornosEmpresa(sb: SB, tenant: string): Promise<Retorno[]> {
  return ok(await sb.rpc("retornos_empresa", { p_tenant: tenant })) as Retorno[];
}

export async function carregarSelo(sb: SB, tenant: string): Promise<{ criterios: CriteriosSelo; selo: Selo | null }> {
  const [c, s] = await Promise.all([
    sb.rpc("criterios_selo", { p_tenant: tenant }),
    sb.from("selos").select("codigo, ano, pontuacao, emitido_em, valido_ate").eq("tenant_id", tenant).order("ano", { ascending: false }).limit(1),
  ]);
  return { criterios: ok(c) as CriteriosSelo, selo: (ok(s) as Selo[])[0] ?? null };
}
