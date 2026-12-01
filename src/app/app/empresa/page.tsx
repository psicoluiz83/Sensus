"use client";

import { JornadaNR1, type Pendencia } from "@/components/Jornada";
import { CabecalhoPagina, Pagina } from "@/components/Shell";
import { Aviso } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { dataBR, ok, useCarga } from "@/lib/dados";
import type { DadosJornada } from "@/lib/jornada";
import { useEmpresa } from "./contexto";
import { useState } from "react";
import { bloqueioRota, type Modulo } from "@/lib/planos";

export default function InicioEmpresa() {
  const { sb } = useAuth();
  const { tenant, ghes, campanhas } = useEmpresa();
  const [modulos, setModulos] = useState<Modulo[] | null>(null);
  const [pendencias, setPendencias] = useState<Pendencia[]>([]);

  const { dados, erro } = useCarga(async (): Promise<DadosJornada> => {
    const completa = campanhas.find((c) => c.tipo === "COMPLETA" && c.status !== "CANCELADA");
    const [part, planos, den, cap, inv, selo, aval, adesao, planoT] = await Promise.all([
      sb.from("registros_participacao").select("tipo").eq("tenant_id", tenant.id),
      sb.from("planos_acao").select("status, eficacia, avaliacao_risco_id, o_que_fazer, quem_responsavel, quando_prazo").eq("tenant_id", tenant.id),
      sb.rpc("indicadores_denuncias", { p_tenant: tenant.id }),
      sb.from("capacitacoes").select("id", { count: "exact", head: true }).eq("tenant_id", tenant.id).gte("concluido_em", new Date(Date.now() - 365 * 864e5).toISOString().slice(0, 10)),
      sb.from("inventarios_risco").select("revisar_ate").eq("tenant_id", tenant.id).eq("status", "VALIDADO_E_ASSINADO").order("assinado_em", { ascending: false }).limit(1),
      sb.from("selos").select("valido_ate").eq("tenant_id", tenant.id).gte("valido_ate", new Date().toISOString().slice(0, 10)).limit(1),
      completa ? sb.from("avaliacoes_risco_consolidadas").select("id, nivel_risco, escopo").eq("campanha_id", completa.id) : Promise.resolve({ data: [], error: null }),
      completa ? sb.rpc("adesao_campanha", { p_campanha: completa.id }) : Promise.resolve({ data: [], error: null }),
      sb.from("tenants").select("plano:planos(modulos)").eq("id", tenant.id).single(),
    ]);
    const plx = (planoT.data as unknown as { plano: { modulos: Modulo[] } | { modulos: Modulo[] }[] | null } | null)?.plano;
    setModulos((Array.isArray(plx) ? plx[0]?.modulos : plx?.modulos) ?? null);
    const tipos = (ok(part) as { tipo: string }[]).map((x) => x.tipo);
    const pl = ok(planos) as { status: string; eficacia: string | null; avaliacao_risco_id: string; o_que_fazer: string; quem_responsavel: string; quando_prazo: string }[];
    const h = new Date().toISOString().slice(0, 10);
    const vencDen = ((ok(den) as { vencidas: number }[]) ?? []).reduce((s, x) => s + Number(x.vencidas), 0);
    setPendencias([
      ...pl.filter((p) => p.status !== "CONCLUIDO" && p.quando_prazo < h).map((p) => ({ texto: `Ação vencida: ${p.o_que_fazer} (${p.quem_responsavel})`, rota: "/plano", urgente: true })),
      ...(vencDen ? [{ texto: `${vencDen} denúncia(s) com prazo de resposta vencido`, rota: "/denuncias", urgente: true }] : []),
      ...(completa && completa.status === "EM_COLETA" && completa.data_fim < h ? [{ texto: "A coleta passou da data de fim: encerre para liberar a análise", rota: "/campanhas" }] : []),
    ]);
    const av = ok(aval) as { id: string; nivel_risco: string; escopo: string }[];
    const comAcao = new Set(pl.map((p) => p.avaliacao_risco_id));
    const ad = (ok(adesao) as { colaboradores_ativos: number; respondentes: number }[]) ?? [];
    const tot = ad.reduce((s, a) => s + Number(a.colaboradores_ativos), 0);
    const resp = ad.reduce((s, a) => s + Number(a.respondentes), 0);
    const st = completa?.status;
    const ativos = ghes.filter((g) => g.ativo);
    return {
      setores: ativos.length,
      setoresDescritos: ativos.filter((g) => (g.descricao_atividades ?? "").length > 10 && (g.descricao_processos_ambientes ?? "").length > 10).length,
      consultaPrevia: tipos.includes("CONSULTA_PREVIA"),
      campanha: !st ? "NENHUMA" : st === "RASCUNHO" ? "RASCUNHO" : st === "EM_COLETA" ? "COLETA" : st === "VALIDADO_E_ASSINADO" ? "ASSINADA" : "ANALISE",
      adesaoPct: tot ? Math.round((100 * resp) / tot) : null,
      acoes: pl.length,
      acoesConcluidas: pl.filter((p) => p.status === "CONCLUIDO").length,
      riscosSemAcao: av.filter((a) => a.escopo !== "EMPRESA" && (a.nivel_risco === "ALTO" || a.nivel_risco === "CRITICO") && !comAcao.has(a.id)).length,
      denunciasVencidas: ((ok(den) as { vencidas: number }[]) ?? []).reduce((s, x) => s + Number(x.vencidas), 0),
      capacitacoes: cap.count ?? 0,
      pulsos: campanhas.filter((c) => c.tipo !== "COMPLETA").length,
      eficaciaAferida: pl.filter((p) => p.eficacia && p.eficacia !== "PENDENTE").length,
      comunicacaoResultados: tipos.includes("COMUNICACAO_RESULTADOS"),
      revisarAte: (ok(inv) as { revisar_ate: string | null }[])[0]?.revisar_ate ? dataBR((ok(inv) as { revisar_ate: string }[])[0].revisar_ate) : null,
      selo: (ok(selo) as unknown[]).length > 0,
    };
  }, [sb, tenant.id, ghes, campanhas]);

  return (
    <Pagina>
      <CabecalhoPagina grupo={tenant.nome_fantasia ?? tenant.razao_social} titulo="Jornada NR-1"
        descricao="O caminho completo da gestão dos riscos psicossociais, do cadastro dos setores ao inventário assinado, ao plano de ação e à prova de eficácia. Cada etapa explica o que fazer e por quê." />
      {erro && <Aviso tom="alerta">{erro}</Aviso>}
      {dados ? <JornadaNR1 pendencias={pendencias} dados={dados} base="/app/empresa" bloqueio={bloqueioRota(modulos)} /> : !erro && <p className="py-12 text-center text-muted">Carregando…</p>}
    </Pagina>
  );
}
