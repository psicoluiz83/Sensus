"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Aviso, Cartao, SeloNivel } from "@/components/ui";
import { msgErro, useAuth } from "@/lib/auth";
import { ENTRADA, dataBR, hoje, ok, somarDias, useCarga, type AvaliacaoLinha, type PlanoAcao } from "@/lib/dados";
import { MEDIDAS, ROTULO_HIERARQUIA, dimPorId } from "@/lib/instrumento";
import { useEmpresa } from "../contexto";
import { CabecalhoPagina } from "@/components/Shell";

const COLUNAS: { id: PlanoAcao["status"]; nome: string }[] = [
  { id: "PENDENTE", nome: "Pendente" },
  { id: "EM_ANDAMENTO", nome: "Em andamento" },
  { id: "CONCLUIDO", nome: "Concluído" },
];
const ROT_EFICACIA: Record<PlanoAcao["eficacia"], { t: string; cor: string }> = {
  PENDENTE: { t: "Eficácia não aferida", cor: "var(--muted)" },
  EFICAZ: { t: "Eficaz", cor: "var(--risco-baixo)" },
  PARCIAL: { t: "Parcialmente eficaz", cor: "var(--risco-medio)" },
  INEFICAZ: { t: "Ineficaz: rever a ação", cor: "var(--risco-critico)" },
};

export default function PlanoAcaoPage() {
  const { sb } = useAuth();
  const { tenant, campanhas, ghes, recarregar: recEmpresa } = useEmpresa();
  const completas = campanhas.filter((c) => c.tipo === "COMPLETA" && (c.status === "EM_ANALISE_CLINICA" || c.status === "VALIDADO_E_ASSINADO"));
  const { dados, recarregar } = useCarga(async () => {
    const [p, a] = await Promise.all([
      sb.from("planos_acao").select("*").eq("tenant_id", tenant.id).order("quando_prazo"),
      completas[0] ? sb.from("avaliacoes_risco_consolidadas").select("*").eq("campanha_id", completas[0].id) : Promise.resolve({ data: [], error: null }),
    ]);
    return { planos: ok(p) as PlanoAcao[], aval: ok(a) as AvaliacaoLinha[] };
  }, [sb, tenant.id, completas[0]?.id]);
  const [msg, setMsg] = useState<string | null>(null);
  const [nova, setNova] = useState<{ aval: string; medida: string; oQue: string; porQue: string; quem: string; quando: string; como: string; onde: string; indicador: string } | null>(null);

  const riscos = useMemo(
    () =>
      (dados?.aval ?? [])
        .filter((a) => a.escopo !== "EMPRESA" && dimPorId.get(a.dimensao_id)?.tipo === "FATOR_RISCO" && a.nivel_risco !== "BAIXO")
        .sort((a, b) => b.probabilidade * b.severidade - a.probabilidade * a.severidade),
    [dados],
  );

  function iniciar(a: AvaliacaoLinha) {
    const m = MEDIDAS.find((x) => x.dimensao_id === a.dimensao_id);
    setNova({
      aval: a.id, medida: m?.id ?? "", oQue: m?.titulo ?? "", onde: a.rotulo_grupo,
      porQue: `${dimPorId.get(a.dimensao_id)?.nome} em nível ${a.nivel_risco.toLowerCase()} (${a.probabilidade}x${a.severidade}) em ${a.rotulo_grupo}`,
      quem: "", quando: somarDias(60), como: m?.descricao ?? "", indicador: m?.indicador_eficacia ?? "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function salvarNova(e: React.FormEvent) {
    e.preventDefault();
    if (!nova) return;
    const a = dados!.aval.find((x) => x.id === nova.aval)!;
    const m = MEDIDAS.find((x) => x.id === nova.medida);
    const { error } = await sb.from("planos_acao").insert({
      tenant_id: tenant.id, avaliacao_risco_id: a.id, o_que_fazer: nova.oQue, por_que: nova.porQue, onde: nova.onde, quem_responsavel: nova.quem,
      quando_prazo: nova.quando, como_executar: nova.como, hierarquia: m?.hierarquia ?? null, indicador_eficacia: nova.indicador,
      dimensao_id: a.dimensao_id, linha_base: a.media_score,
    });
    if (error) return setMsg(msgErro(error));
    setNova(null);
    recarregar();
  }

  async function mover(p: PlanoAcao, status: PlanoAcao["status"]) {
    const { error } = await sb.from("planos_acao").update({ status, concluido_em: status === "CONCLUIDO" ? hoje() : null }).eq("id", p.id);
    if (error) setMsg(msgErro(error));
    recarregar();
  }

  async function enviarEvidencia(p: PlanoAcao, arq: File) {
    const caminho = `${tenant.id}/${p.id}/${Date.now()}-${arq.name.replace(/[^\w.\-]+/g, "_")}`;
    const { error } = await sb.storage.from("sensus-evidencias").upload(caminho, arq);
    if (error) return setMsg(msgErro(error));
    await sb.from("planos_acao").update({ url_evidencia_storage: caminho }).eq("id", p.id);
    recarregar();
  }

  async function verEvidencia(p: PlanoAcao) {
    const { data, error } = await sb.storage.from("sensus-evidencias").createSignedUrl(p.url_evidencia_storage!, 120);
    if (error) return setMsg(msgErro(error));
    window.open(data.signedUrl, "_blank");
  }

  /** Ciclo de Eficácia: pesquisa curta só do fator tratado, no grupo que tinha o risco. */
  async function abrirAfericao(p: PlanoAcao) {
    setMsg(null);
    const a = dados!.aval.find((x) => x.id === p.avaliacao_risco_id);
    const alvo = a && a.ghes_incluidos.length ? a.ghes_incluidos : ghes.filter((g) => g.ativo).map((g) => g.id);
    const { data, error } = await sb.from("campanhas_avaliacao").insert({
      tenant_id: tenant.id, titulo: `Aferição de eficácia: ${p.o_que_fazer}`, instrumento_base: "SENSUS-FPT-v1", data_inicio: hoje(), data_fim: somarDias(21),
      status: "EM_COLETA", tipo: "EFICACIA", dimensoes: [p.dimensao_id], ghes_alvo: alvo, plano_acao_id: p.id,
    }).select("id").single();
    if (error) return setMsg(msgErro(error));
    for (const g of alvo) {
      const total = ghes.find((x) => x.id === g)?.total_colaboradores_ativos ?? 10;
      await sb.rpc("criar_link_coleta", { p_campanha: data.id, p_ghe: g, p_max: Math.max(10, Math.ceil(total * 1.5)) });
    }
    await sb.from("planos_acao").update({ pulso_campanha_id: data.id }).eq("id", p.id);
    await recEmpresa();
    recarregar();
    setMsg("Aferição aberta. Compartilhe os QR Codes em Campanhas; quando houver respostas suficientes, volte aqui e calcule o resultado.");
  }

  async function calcular(p: PlanoAcao) {
    setMsg(null);
    const { data, error } = await sb.rpc("resultado_pulso", { p_campanha: p.pulso_campanha_id });
    if (error) return setMsg(msgErro(error));
    const g = (data as { escopo: string; dimensao_id: string; n: number; media: number }[]).find((r) => r.escopo === "GERAL" && r.dimensao_id === p.dimensao_id);
    if (!g) return setMsg("Ainda não há respostas suficientes (mínimo de 5) para calcular a aferição.");
    const queda = Number(p.linha_base ?? 0) - Number(g.media);
    const eficacia: PlanoAcao["eficacia"] = queda >= 0.3 ? "EFICAZ" : queda >= 0.1 ? "PARCIAL" : "INEFICAZ";
    const { error: e2 } = await sb.from("planos_acao").update({ resultado_afericao_media: g.media, eficacia, afericao_em: hoje() }).eq("id", p.id);
    if (e2) return setMsg(msgErro(e2));
    recarregar();
  }

  const medidasDaDim = nova ? MEDIDAS.filter((m) => m.dimensao_id === dados?.aval.find((a) => a.id === nova.aval)?.dimensao_id) : [];

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <CabecalhoPagina grupo="Gestão do risco" titulo="Plano de ação (5W2H)" />
      {msg && <Aviso>{msg}</Aviso>}

      {nova && (
        <Cartao titulo="Nova ação">
          <form onSubmit={salvarNova} className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm sm:col-span-2">Medida da biblioteca (ordem de prioridade da NR-1)
              <select value={nova.medida} onChange={(e) => { const m = MEDIDAS.find((x) => x.id === e.target.value); setNova({ ...nova, medida: e.target.value, oQue: m?.titulo ?? nova.oQue, como: m?.descricao ?? nova.como, indicador: m?.indicador_eficacia ?? nova.indicador }); }} className={ENTRADA}>
                <option value="">Ação própria</option>
                {medidasDaDim.map((m) => <option key={m.id} value={m.id}>{ROTULO_HIERARQUIA[m.hierarquia]} · {m.titulo}</option>)}
              </select>
            </label>
            <label className="text-sm">O que fazer<input required value={nova.oQue} onChange={(e) => setNova({ ...nova, oQue: e.target.value })} className={ENTRADA} /></label>
            <label className="text-sm">Onde<input value={nova.onde} onChange={(e) => setNova({ ...nova, onde: e.target.value })} className={ENTRADA} /></label>
            <label className="text-sm sm:col-span-2">Por quê<input required value={nova.porQue} onChange={(e) => setNova({ ...nova, porQue: e.target.value })} className={ENTRADA} /></label>
            <label className="text-sm">Quem é o responsável<input required value={nova.quem} onChange={(e) => setNova({ ...nova, quem: e.target.value })} className={ENTRADA} /></label>
            <label className="text-sm">Quando (prazo)<input type="date" required value={nova.quando} onChange={(e) => setNova({ ...nova, quando: e.target.value })} className={ENTRADA} /></label>
            <label className="text-sm sm:col-span-2">Como executar<textarea rows={2} required value={nova.como} onChange={(e) => setNova({ ...nova, como: e.target.value })} className={ENTRADA} /></label>
            <label className="text-sm sm:col-span-2">Como aferir a eficácia<input value={nova.indicador} onChange={(e) => setNova({ ...nova, indicador: e.target.value })} className={ENTRADA} /></label>
            <div className="flex gap-2"><button className="btn text-sm">Salvar ação</button><button type="button" onClick={() => setNova(null)} className="rounded-full border border-line px-4 py-2 text-sm">Cancelar</button></div>
          </form>
        </Cartao>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        {COLUNAS.map((col) => {
          const lista = dados?.planos.filter((p) => p.status === col.id) ?? [];
          return (
            <div key={col.id} className="rounded-xl bg-surface2 p-3">
              <h2 className="mb-3 flex justify-between text-sm">{col.nome}<span className="font-mono text-xs text-muted">{lista.length}</span></h2>
              <ul className="space-y-3">
                {lista.map((p) => (
                  <li key={p.id} className="card space-y-2 p-3 text-sm">
                    <b className="block">{p.o_que_fazer}</b>
                    <dl className="grid grid-cols-[auto_1fr] gap-x-2 gap-y-1 text-xs">
                      <dt className="text-muted">Por quê</dt><dd>{p.por_que}</dd>
                      <dt className="text-muted">Quem</dt><dd>{p.quem_responsavel}</dd>
                      <dt className="text-muted">Quando</dt><dd className="font-mono">{dataBR(p.quando_prazo)}</dd>
                      {p.hierarquia && (<><dt className="text-muted">Tipo</dt><dd>{ROTULO_HIERARQUIA[p.hierarquia as keyof typeof ROTULO_HIERARQUIA]}</dd></>)}
                    </dl>
                    <details className="text-xs"><summary className="cursor-pointer text-muted">Como fazer e aferir</summary><p className="mt-1">{p.como_executar}</p>{p.indicador_eficacia && <p className="mt-1 text-muted">Aferição: {p.indicador_eficacia}</p>}</details>
                    <div className="flex flex-wrap gap-1.5">
                      {COLUNAS.filter((x) => x.id !== p.status).map((x) => <button key={x.id} type="button" onClick={() => mover(p, x.id)} className="rounded-full border border-line px-2.5 py-1 text-xs">→ {x.nome}</button>)}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {p.url_evidencia_storage ? <button type="button" onClick={() => verEvidencia(p)} className="underline">📎 Ver evidência</button> : <span className="text-muted">Sem evidência</span>}
                      <label className="cursor-pointer underline">Enviar evidência<input type="file" className="sr-only" accept=".pdf,.png,.jpg,.jpeg,.webp,.docx,.xlsx" onChange={(e) => e.target.files?.[0] && enviarEvidencia(p, e.target.files[0])} /></label>
                    </div>
                    {p.dimensao_id && (
                      <div className="rounded-lg border border-line p-2 text-xs">
                        <span className="font-bold" style={{ color: ROT_EFICACIA[p.eficacia].cor }}>{ROT_EFICACIA[p.eficacia].t}</span>
                        {p.resultado_afericao_media !== null && <span className="block font-mono">Exposição: {Number(p.linha_base).toFixed(2)} → {Number(p.resultado_afericao_media).toFixed(2)} ({dataBR(p.afericao_em)})</span>}
                        {!p.pulso_campanha_id && p.status === "CONCLUIDO" && <button type="button" onClick={() => abrirAfericao(p)} className="mt-1 block underline">Aferir eficácia (pesquisa curta no grupo)</button>}
                        {!p.pulso_campanha_id && p.status !== "CONCLUIDO" && <span className="mt-1 block text-muted">A aferição é liberada quando a ação for concluída. O ideal é medir de 60 a 90 dias depois.</span>}
                        {p.pulso_campanha_id && <span className="mt-1 flex gap-3"><button type="button" onClick={() => calcular(p)} className="underline">Calcular resultado</button><Link href="/app/empresa/campanhas" className="underline">QR da aferição</Link></span>}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <Cartao titulo="Riscos médios, altos e críticos da última avaliação">
        {riscos.length === 0 ? (
          <p className="text-sm text-muted">Os riscos aparecem aqui depois da consolidação pela clínica.</p>
        ) : (
          <ul className="space-y-2">
            {riscos.map((a) => {
              const n = dados!.planos.filter((p) => p.avaliacao_risco_id === a.id).length;
              return (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-surface2 px-3 py-2 text-sm">
                  <span><b>{dimPorId.get(a.dimensao_id)?.nome}</b> · {a.rotulo_grupo} <span className="text-xs text-muted">{n ? `${n} ação(ões)` : "sem ação"}</span></span>
                  <span className="flex items-center gap-2"><SeloNivel nivel={a.nivel_risco} /><button type="button" onClick={() => iniciar(a)} className="rounded-full border border-line px-3 py-1 text-xs">+ Ação</button></span>
                </li>
              );
            })}
          </ul>
        )}
      </Cartao>
    </main>
  );
}
