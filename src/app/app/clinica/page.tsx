"use client";

import Link from "next/link";
import { useState } from "react";
import { Aviso, Cartao } from "@/components/ui";
import { msgErro, useAuth } from "@/lib/auth";
import { STATUS_CAMPANHA, dataBR, ok, useCarga, type Campanha, type Ghe, type Tenant } from "@/lib/dados";
import { dimensoesMotor, perguntasMotor } from "@/lib/instrumento";
import { calcularMatrizRisco, type RespostaBruta } from "@/lib/risco";
import { CabecalhoPagina } from "@/components/Shell";

/** Fila da clínica: campanhas das empresas atendidas, consolidação e acesso à auditoria. */
export default function Fila() {
  const { sb } = useAuth();
  const { dados, recarregar } = useCarga(async () => {
    const [t, c] = await Promise.all([
      sb.from("tenants").select("*").order("razao_social"),
      sb.from("campanhas_avaliacao").select("*").eq("tipo", "COMPLETA").neq("status", "CANCELADA").order("data_fim", { ascending: false }),
    ]);
    return { tenants: ok(t) as Tenant[], campanhas: ok(c) as Campanha[] };
  }, [sb]);
  const [msg, setMsg] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);

  async function consolidar(c: Campanha) {
    setMsg(null);
    setOcupado(c.id);
    try {
      const tenant = dados!.tenants.find((t) => t.id === c.tenant_id)!;
      const ghes = ok(await sb.from("ghes").select("*").eq("tenant_id", c.tenant_id)) as Ghe[];
      // respostas em páginas de 1000 (limite da API)
      const respostas: RespostaBruta[] = [];
      for (let de = 0; ; de += 1000) {
        const pag = ok(await sb.from("respostas_anonimas").select("token_anonimo,ghe_id,pergunta_id,valor_resposta").eq("campanha_id", c.id).order("id").range(de, de + 999)) as { token_anonimo: string; ghe_id: string; pergunta_id: string; valor_resposta: number }[];
        respostas.push(...pag.map((r) => ({ tokenAnonimo: r.token_anonimo, gheId: r.ghe_id, perguntaId: r.pergunta_id, valor: r.valor_resposta })));
        if (pag.length < 1000) break;
      }
      const saida = calcularMatrizRisco({
        dimensoes: dimensoesMotor(), perguntas: perguntasMotor(), respostas,
        ghes: ghes.map((g) => ({ id: g.id, nome: g.nome_setor, paiId: g.ghe_pai_id, totalColaboradoresAtivos: g.total_colaboradores_ativos })),
        criterios: { kMinimo: tenant.k_minimo },
      });
      if (saida.agrupamento.bloqueadoTotal) throw new Error(`A campanha tem menos de ${Math.max(5, tenant.k_minimo)} respondentes: não é possível consolidar sem quebrar o anonimato.`);

      const existentes = ok(await sb.from("avaliacoes_risco_consolidadas").select("id").eq("campanha_id", c.id)) as { id: string }[];
      if (existentes.length) {
        const planos = ok(await sb.from("planos_acao").select("id").in("avaliacao_risco_id", existentes.map((x) => x.id))) as { id: string }[];
        if (planos.length) throw new Error("A empresa já criou ações sobre esta consolidação. Ajuste os itens na auditoria em vez de reconsolidar.");
        ok(await sb.from("avaliacoes_risco_consolidadas").delete().eq("campanha_id", c.id));
      }
      const linhas = saida.resultados.map((r) => ({
        tenant_id: c.tenant_id, campanha_id: c.id, escopo: r.grupo.escopo, ghe_id: r.grupo.gheId, ghes_incluidos: r.grupo.ghesIncluidos,
        rotulo_grupo: r.grupo.rotulo, dimensao_id: r.dimensaoId, n_respondentes: r.nRespondentes, media_score: r.mediaScore, prevalencia_alta: r.prevalenciaAlta,
        probabilidade_calculada: r.probabilidadeCalculada, severidade_calculada: r.severidadeCalculada, probabilidade: r.probabilidade, severidade: r.severidade,
        nivel_risco_calculado: r.nivelRiscoCalculado, nivel_risco: r.nivelRisco, alertas: r.alertas,
      }));
      for (let i = 0; i < linhas.length; i += 200) ok(await sb.from("avaliacoes_risco_consolidadas").insert(linhas.slice(i, i + 200)));
      const inv = await sb.from("inventarios_risco").select("id").eq("campanha_id", c.id).maybeSingle();
      if (!inv.data) ok(await sb.from("inventarios_risco").insert({ tenant_id: c.tenant_id, campanha_id: c.id }));
      ok(await sb.from("campanhas_avaliacao").update({ status: "EM_ANALISE_CLINICA" }).eq("id", c.id));
      setMsg(`Consolidado: ${saida.resultados.length} resultados em ${saida.agrupamento.grupos.length} grupos, com ${saida.agrupamento.geral?.nRespondentes} respondentes.`);
      recarregar();
    } catch (e) {
      setMsg(msgErro(e));
    } finally {
      setOcupado(null);
    }
  }

  const nome = (id: string) => { const t = dados?.tenants.find((x) => x.id === id); return t?.nome_fantasia ?? t?.razao_social; };
  const ordem: Campanha["status"][] = ["COLETA_ENCERRADA", "EM_ANALISE_CLINICA", "EM_COLETA", "RASCUNHO", "VALIDADO_E_ASSINADO"];
  const lista = (dados?.campanhas ?? []).slice().sort((a, b) => ordem.indexOf(a.status) - ordem.indexOf(b.status));

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <CabecalhoPagina grupo="Avaliação técnica" titulo="Fila de empresas" />
      {msg && <Aviso>{msg}</Aviso>}
      {dados && dados.tenants.length === 0 && <Aviso>Nenhuma empresa vinculada à sua clínica ainda.</Aviso>}
      <Cartao>
        <ul className="divide-y divide-[var(--line)]">
          {lista.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
              <span><b>{nome(c.tenant_id)}</b><span className="block text-xs text-muted">{c.titulo} · coleta até {dataBR(c.data_fim)}</span></span>
              <span className="flex items-center gap-2">
                <span className="rounded-full bg-surface2 px-3 py-1 text-xs font-semibold">{STATUS_CAMPANHA[c.status]}</span>
                {c.status === "COLETA_ENCERRADA" && <button type="button" disabled={!!ocupado} onClick={() => consolidar(c)} className="btn px-3 py-1.5 text-xs">{ocupado === c.id ? "Consolidando…" : "Consolidar"}</button>}
                {(c.status === "EM_ANALISE_CLINICA" || c.status === "VALIDADO_E_ASSINADO") && <Link href={`/app/clinica/campanha/${c.id}`} className="btn px-3 py-1.5 text-xs">{c.status === "EM_ANALISE_CLINICA" ? "Auditar e assinar" : "Ver"}</Link>}
              </span>
            </li>
          ))}
        </ul>
      </Cartao>
      <p className="text-xs text-muted">A consolidação roda o motor de risco com as respostas anônimas da campanha, aplica o mínimo de 5 por grupo e grava os resultados para a sua auditoria. As respostas individuais só são vistas pela clínica.</p>
    </main>
  );
}
