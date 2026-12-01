"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { MatrizRisco } from "@/components/MatrizRisco";
import { RadarDimensoes } from "@/components/RadarDimensoes";
import { Aviso, Cartao, Indicador, ROTULO_ALERTA, SeloNivel } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { STATUS_CAMPANHA, dataBR, ok, paraResultado, useCarga, type AvaliacaoLinha, type Inventario } from "@/lib/dados";
import { dimPorId } from "@/lib/instrumento";
import { useEmpresa } from "../contexto";

interface Adesao { ghe_id: string; nome_setor: string; colaboradores_ativos: number; convites_enviados: number; respondentes: number; adesao_pct: number | null }

export default function PainelEmpresa() {
  const { sb } = useAuth();
  const { tenant, campanhas, ghes } = useEmpresa();
  const completas = campanhas.filter((c) => c.tipo === "COMPLETA");
  const [campId, setCampId] = useState(completas[0]?.id ?? "");
  const camp = completas.find((c) => c.id === campId);
  const [grupoSel, setGrupoSel] = useState("EMPRESA");

  const { dados } = useCarga(async () => {
    if (!campId) return null;
    const [a, ad, inv] = await Promise.all([
      sb.from("avaliacoes_risco_consolidadas").select("*").eq("campanha_id", campId),
      sb.rpc("adesao_campanha", { p_campanha: campId }),
      sb.from("inventarios_risco").select("*").eq("campanha_id", campId).maybeSingle(),
    ]);
    return { aval: ok(a) as AvaliacaoLinha[], adesao: ok(ad) as Adesao[], inv: (inv.data as Inventario) ?? null };
  }, [sb, campId]);

  const resultados = useMemo(() => (dados?.aval ?? []).map(paraResultado), [dados]);
  const particao = resultados.filter((r) => r.grupo.escopo !== "EMPRESA");
  const geral = resultados.filter((r) => r.grupo.escopo === "EMPRESA");
  const grupos = [...new Map(resultados.map((r) => [r.grupo.chave, r.grupo])).values()];
  const doGrupo = resultados.filter((r) => r.grupo.chave === grupoSel);
  const ranking = doGrupo.filter((r) => r.tipo === "FATOR_RISCO").sort((a, b) => b.scoreRisco - a.scoreRisco);
  const totalColab = ghes.reduce((s, g) => s + g.total_colaboradores_ativos, 0);
  const totalResp = dados?.adesao.reduce((s, a) => s + Number(a.respondentes), 0) ?? 0;

  async function baixarInventario() {
    if (!dados?.inv?.storage_path_pdf) return;
    const { data, error } = await sb.storage.from("sensus-inventarios").createSignedUrl(dados.inv.storage_path_pdf, 120);
    if (error) return alert("Não foi possível gerar o link do PDF.");
    window.open(data.signedUrl, "_blank");
  }

  if (completas.length === 0)
    return (
      <main className="mx-auto max-w-4xl space-y-4 px-4 py-10">
        <h1 className="text-2xl">Bem-vindo(a), {tenant.nome_fantasia ?? tenant.razao_social}</h1>
        <Aviso>
          Para começar: 1) cadastre os <Link href="/app/empresa/setores" className="underline">setores</Link>, com descrição das atividades;
          2) crie a <Link href="/app/empresa/campanhas" className="underline">campanha</Link> de avaliação e gere os QR Codes ou convites;
          3) ao encerrar a coleta, a clínica parceira analisa e assina o inventário.
        </Aviso>
      </main>
    );

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted">{tenant.nome_fantasia ?? tenant.razao_social}</p>
          <h1 className="text-2xl sm:text-3xl">Painel de riscos psicossociais</h1>
        </div>
        <select value={campId} onChange={(e) => setCampId(e.target.value)} className="rounded-lg border border-line bg-surface px-3 py-2 text-sm">
          {completas.map((c) => <option key={c.id} value={c.id}>{c.titulo} · {STATUS_CAMPANHA[c.status]}</option>)}
        </select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Indicador rotulo="Adesão" valor={totalColab ? `${Math.round((100 * totalResp) / totalColab)}%` : "—"} detalhe={`${totalResp} de ${totalColab} trabalhadores`} />
        <Indicador rotulo="Situação" valor={<span className="text-lg">{camp ? STATUS_CAMPANHA[camp.status] : "—"}</span>} detalhe={camp ? `${dataBR(camp.data_inicio)} a ${dataBR(camp.data_fim)}` : ""} />
        <Indicador rotulo="Riscos altos e críticos" valor={particao.filter((r) => r.tipo === "FATOR_RISCO" && (r.nivelRisco === "ALTO" || r.nivelRisco === "CRITICO")).length} />
        <Indicador rotulo="Alertas de assédio ou violência" valor={particao.filter((r) => r.alertas.includes("DIMENSAO_CRITICA_COM_RELATOS")).length} />
      </div>

      <Cartao titulo="Adesão por setor">
        <p className="mb-3 text-sm text-muted">Só a contagem de quem respondeu, nunca quem.</p>
        <div className="space-y-2">
          {dados?.adesao.map((a) => {
            const pct = Math.min(100, Number(a.adesao_pct ?? 0));
            return (
              <div key={a.ghe_id} className="grid grid-cols-[minmax(0,10rem)_1fr_auto] items-center gap-3 text-sm">
                <span className="truncate">{a.nome_setor}</span>
                <div className="h-2 overflow-hidden rounded-full bg-surface2"><div className="h-full rounded-full" style={{ width: `${pct}%`, background: "var(--sensus)" }} /></div>
                <span className="w-28 text-right font-mono text-xs text-muted">{a.respondentes}/{a.colaboradores_ativos}</span>
              </div>
            );
          })}
        </div>
      </Cartao>

      {resultados.length === 0 ? (
        <Aviso>Os resultados aparecem aqui depois que a coleta for encerrada e a clínica parceira consolidar a campanha.</Aviso>
      ) : (
        <>
          {camp?.status !== "VALIDADO_E_ASSINADO" && <Aviso>Resultados preliminares, em análise clínica. O inventário fica disponível depois da assinatura do psicólogo.</Aviso>}
          <Cartao titulo="Matriz de risco 5x5"><MatrizRisco resultados={particao} /></Cartao>
          <Cartao
            titulo="Perfil por fator"
            acao={
              <select value={grupoSel} onChange={(e) => setGrupoSel(e.target.value)} className="rounded-lg border border-line bg-surface px-3 py-2 text-sm">
                {grupos.map((g) => <option key={g.chave} value={g.chave}>{g.rotulo} ({g.nRespondentes})</option>)}
              </select>
            }
          >
            <div className="grid gap-6 lg:grid-cols-2">
              <RadarDimensoes grupo={doGrupo} geral={geral} />
              <ol className="space-y-2">
                {ranking.slice(0, 10).map((r) => (
                  <li key={r.dimensaoId} className="flex items-center justify-between gap-3 text-sm">
                    <span>{dimPorId.get(r.dimensaoId)?.nome}
                      {r.alertas.filter((x) => x !== "RESULTADO_AGRUPADO").map((x) => <span key={x} className="ml-1.5 rounded px-1.5 py-0.5 text-[10px] font-bold" style={{ background: "color-mix(in srgb, var(--risco-alto) 15%, transparent)", color: "var(--risco-alto)" }}>{ROTULO_ALERTA[x]}</span>)}
                    </span>
                    <span className="flex items-center gap-2"><span className="font-mono text-xs text-muted">{r.probabilidade}×{r.severidade}</span><SeloNivel nivel={r.nivelRisco} /></span>
                  </li>
                ))}
              </ol>
            </div>
          </Cartao>
        </>
      )}

      <Cartao titulo="Inventário de Riscos Psicossociais">
        {dados?.inv?.status === "VALIDADO_E_ASSINADO" ? (
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <p>Assinado por {dados.inv.nome_assinante}, CRP {dados.inv.crp_assinatura}, em {dataBR(dados.inv.assinado_em)}. Revisão até {dataBR(dados.inv.revisar_ate)}.<br />
              <span className="break-all font-mono text-xs text-muted">SHA-256 {dados.inv.hash_documento}</span></p>
            <button type="button" onClick={baixarInventario} className="btn text-sm">Baixar PDF assinado</button>
          </div>
        ) : (
          <p className="text-sm text-muted">🔒 Disponível depois que o psicólogo validar e assinar.</p>
        )}
      </Cartao>
    </main>
  );
}
