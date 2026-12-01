"use client";

import { AssistenteParecer } from "@/components/modulos/Apoio";
import { CabecalhoPagina } from "@/components/Shell";

import { use, useMemo, useState } from "react";
import { Aviso, Cartao, ROTULO_ALERTA, SeloNivel } from "@/components/ui";
import { msgErro, useAuth } from "@/lib/auth";
import { ENTRADA, STATUS_CAMPANHA, ok, useCarga, type AvaliacaoLinha, type Campanha, type Ghe, type Inventario, type PlanoAcao, type Tenant, paraResultado } from "@/lib/dados";
import { dimPorId } from "@/lib/instrumento";
import { gerarPdfInventario } from "@/lib/pdfInventario";
import { nivelPorScore, resolverCriterios } from "@/lib/risco";

const crit = resolverCriterios();

export default function Auditoria({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { sb, perfil } = useAuth();
  const { dados, recarregar } = useCarga(async () => {
    const camp = ok(await sb.from("campanhas_avaliacao").select("*").eq("id", id).single()) as Campanha;
    const [t, g, a, inv, p, cl] = await Promise.all([
      sb.from("tenants").select("*").eq("id", camp.tenant_id).single(),
      sb.from("ghes").select("*").eq("tenant_id", camp.tenant_id).order("nome_setor"),
      sb.from("avaliacoes_risco_consolidadas").select("*").eq("campanha_id", id),
      sb.from("inventarios_risco").select("*").eq("campanha_id", id).single(),
      sb.from("planos_acao").select("*").eq("tenant_id", camp.tenant_id),
      sb.from("clinicas_parceiras").select("razao_social").eq("id", perfil!.clinica_id!).single(),
    ]);
    return {
      camp, tenant: ok(t) as Tenant, ghes: ok(g) as Ghe[], aval: ok(a) as AvaliacaoLinha[], inv: ok(inv) as Inventario,
      planos: ok(p) as PlanoAcao[], clinica: (ok(cl) as { razao_social: string }).razao_social,
    };
  }, [sb, id]);

  const grupos = useMemo(() => [...new Map((dados?.aval ?? []).filter((a) => a.escopo !== "EMPRESA").map((a) => [a.rotulo_grupo, a])).keys()], [dados]);
  const [grupo, setGrupo] = useState<string | null>(null);
  const grupoSel = grupo ?? grupos[0];
  const [editando, setEditando] = useState<string | null>(null);
  const [rasc, setRasc] = useState({ p: 3, s: 3, just: "", parecer: "" });
  const [texto, setTexto] = useState<{ parecer: string; metodologia: string; criterios: string } | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [assinando, setAssinando] = useState(false);

  if (!dados) return <main className="py-24 text-center text-muted">Carregando…</main>;
  const travado = dados.inv.status !== "EM_ANALISE_CLINICA";
  const linhas = dados.aval.filter((a) => a.rotulo_grupo === grupoSel).sort((a, b) => (dimPorId.get(a.dimensao_id)?.ordem ?? 0) - (dimPorId.get(b.dimensao_id)?.ordem ?? 0));
  const revisaveis = dados.aval.filter((a) => a.escopo !== "EMPRESA");
  const revisadas = revisaveis.filter((a) => a.revisado_em).length;
  const t = texto ?? { parecer: dados.inv.parecer_geral ?? "", metodologia: dados.inv.metodologia ?? "", criterios: dados.inv.criterios_avaliacao ?? "" };

  function abrir(a: AvaliacaoLinha) {
    setRasc({ p: a.probabilidade, s: a.severidade, just: a.justificativa_ajuste ?? "", parecer: a.parecer_psicologo ?? "" });
    setEditando(a.id);
  }
  async function salvar(a: AvaliacaoLinha) {
    setMsg(null);
    const mudou = rasc.p !== a.probabilidade_calculada || rasc.s !== a.severidade_calculada;
    const { error } = await sb.from("avaliacoes_risco_consolidadas").update({
      probabilidade: rasc.p, severidade: rasc.s, nivel_risco: nivelPorScore(rasc.p * rasc.s, crit),
      justificativa_ajuste: mudou ? rasc.just : null, parecer_psicologo: rasc.parecer || null, psicologo_id: perfil!.id, revisado_em: new Date().toISOString(),
    }).eq("id", a.id);
    if (error) return setMsg(msgErro(error));
    setEditando(null);
    recarregar();
  }
  async function revisarTodos() {
    const { error } = await sb.from("avaliacoes_risco_consolidadas").update({ psicologo_id: perfil!.id, revisado_em: new Date().toISOString() }).eq("campanha_id", id).is("revisado_em", null).neq("escopo", "EMPRESA");
    if (error) return setMsg(msgErro(error));
    // o geral da empresa não entra na revisão individual, mas precisa constar como revisado para a assinatura
    await sb.from("avaliacoes_risco_consolidadas").update({ psicologo_id: perfil!.id, revisado_em: new Date().toISOString() }).eq("campanha_id", id).is("revisado_em", null);
    recarregar();
  }
  async function salvarTexto() {
    const { error } = await sb.from("inventarios_risco").update({ parecer_geral: t.parecer, metodologia: t.metodologia || null, criterios_avaliacao: t.criterios || null }).eq("id", dados!.inv.id);
    if (error) return setMsg(msgErro(error));
    setTexto(null);
    recarregar();
  }

  async function assinar() {
    if (!confirm("Assinar o inventário? Depois disso, a classificação fica travada e o documento é liberado à empresa.")) return;
    setAssinando(true);
    setMsg(null);
    try {
      // o geral da empresa também precisa estar marcado como revisado
      await sb.from("avaliacoes_risco_consolidadas").update({ psicologo_id: perfil!.id, revisado_em: new Date().toISOString() }).eq("campanha_id", id).eq("escopo", "EMPRESA").is("revisado_em", null);
      const respondentes = dados!.aval.find((a) => a.escopo === "EMPRESA")?.n_respondentes ?? 0;
      const { bytes, hash } = await gerarPdfInventario({
        tenant: dados!.tenant, clinica: dados!.clinica, campanha: dados!.camp, ghes: dados!.ghes, aval: dados!.aval,
        planos: dados!.planos.filter((p) => dados!.aval.some((a) => a.id === p.avaliacao_risco_id)),
        inventario: { ...dados!.inv, parecer_geral: t.parecer, metodologia: t.metodologia || null, criterios_avaliacao: t.criterios || null },
        assinante: { nome: perfil!.nome, crp: perfil!.crp_registro! }, respondentes,
      });
      const caminho = `${dados!.tenant.id}/${id}/v${dados!.inv.versao}-${hash.slice(0, 12)}.pdf`;
      const up = await sb.storage.from("sensus-inventarios").upload(caminho, new Blob([bytes as BlobPart], { type: "application/pdf" }), { contentType: "application/pdf" });
      if (up.error) throw up.error;
      ok(await sb.from("inventarios_risco").update({ parecer_geral: t.parecer, metodologia: t.metodologia || null, criterios_avaliacao: t.criterios || null }).eq("id", dados!.inv.id));
      const { error } = await sb.rpc("assinar_inventario", { p_inventario: dados!.inv.id, p_hash_documento: hash, p_storage_path: caminho });
      if (error) throw error;
      setMsg("Inventário assinado e liberado à empresa.");
      recarregar();
    } catch (e) {
      setMsg(msgErro(e));
    } finally {
      setAssinando(false);
    }
  }

  async function baixar() {
    const { data } = await sb.storage.from("sensus-inventarios").createSignedUrl(dados!.inv.storage_path_pdf!, 120);
    if (data) window.open(data.signedUrl, "_blank");
  }

  const podeAssinar = !travado && revisadas === revisaveis.length && t.parecer.trim().length >= 40 && !!perfil?.crp_registro;

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      <CabecalhoPagina grupo="Avaliação técnica" titulo={`Auditoria: ${dados.camp.titulo}`} descricao={<>{dados.tenant.nome_fantasia ?? dados.tenant.razao_social} · {STATUS_CAMPANHA[dados.camp.status]}</>} />
      {msg && <Aviso>{msg}</Aviso>}
      {travado && <Aviso>Inventário assinado por {dados.inv.nome_assinante}, CRP {dados.inv.crp_assinatura}. A classificação está travada. <button type="button" onClick={baixar} className="underline">Baixar PDF</button></Aviso>}

      <Cartao titulo="Classificação por grupo" acao={<select value={grupoSel} onChange={(e) => { setGrupo(e.target.value); setEditando(null); }} className="rounded-lg border border-line bg-surface px-3 py-2 text-sm">{grupos.map((g) => <option key={g}>{g}</option>)}</select>}>
        <p className="mb-3 text-sm text-muted">Revisados: <b className="font-mono text-ink">{revisadas}/{revisaveis.length}</b>. Ajustes de probabilidade ou severidade exigem justificativa técnica (mínimo de 20 caracteres), com base na análise qualitativa.</p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="text-left text-xs text-muted"><tr><th className="py-2">Fator</th><th>n</th><th>Média</th><th>Alta exp.</th><th>P×S</th><th>Nível</th><th>Alertas</th><th className="text-right">Revisão</th></tr></thead>
            <tbody>
              {linhas.map((a) => {
                const d = dimPorId.get(a.dimensao_id);
                const mudou = rasc.p !== a.probabilidade_calculada || rasc.s !== a.severidade_calculada;
                return (
                  <tr key={a.id} className="border-t border-line align-top">
                    <td className="py-2.5 pr-2"><b>{d?.nome}</b>{d?.tipo === "INDICADOR_SAUDE" && <span className="ml-1 text-xs text-muted">(indicador)</span>}
                      {editando === a.id && (
                        <div className="mt-3 space-y-2 rounded-lg bg-surface2 p-3">
                          <div className="flex flex-wrap items-center gap-3 text-xs">
                            <label>Probabilidade <select value={rasc.p} onChange={(e) => setRasc({ ...rasc, p: Number(e.target.value) })} className="ml-1 rounded border border-line bg-surface px-2 py-1">{[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</select></label>
                            <label>Severidade <select value={rasc.s} onChange={(e) => setRasc({ ...rasc, s: Number(e.target.value) })} className="ml-1 rounded border border-line bg-surface px-2 py-1">{[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</select></label>
                            <SeloNivel nivel={nivelPorScore(rasc.p * rasc.s, crit)} />
                          </div>
                          {mudou && <textarea rows={2} placeholder="Justificativa técnica do ajuste" value={rasc.just} onChange={(e) => setRasc({ ...rasc, just: e.target.value })} className={`${ENTRADA} text-xs`} />}
                          <textarea rows={2} placeholder="Parecer sobre este fator (opcional)" value={rasc.parecer} onChange={(e) => setRasc({ ...rasc, parecer: e.target.value })} className={`${ENTRADA} text-xs`} />
                          <div className="flex gap-2">
                            <button type="button" disabled={mudou && rasc.just.trim().length < 20} onClick={() => salvar(a)} className="btn px-3 py-1.5 text-xs">Salvar revisão</button>
                            <button type="button" onClick={() => setEditando(null)} className="rounded-full border border-line px-3 py-1.5 text-xs">Cancelar</button>
                          </div>
                        </div>
                      )}
                    </td>
                    <td className="font-mono">{a.n_respondentes}</td>
                    <td className="font-mono">{Number(a.media_score).toFixed(2)}</td>
                    <td className="font-mono">{Number(a.prevalencia_alta).toFixed(0)}%</td>
                    <td className="font-mono">{a.probabilidade}×{a.severidade}{(a.probabilidade !== a.probabilidade_calculada || a.severidade !== a.severidade_calculada) && <span className="block text-[10px] text-muted">calc. {a.probabilidade_calculada}×{a.severidade_calculada}</span>}</td>
                    <td><SeloNivel nivel={a.nivel_risco} /></td>
                    <td className="text-xs text-muted">{a.alertas.filter((x) => x !== "RESULTADO_AGRUPADO").map((x) => ROTULO_ALERTA[x]).join(", ") || "—"}</td>
                    <td className="text-right">{a.revisado_em ? <button type="button" disabled={travado} onClick={() => abrir(a)} className="text-xs font-bold" style={{ color: "var(--risco-baixo)" }}>✓ Revisado</button> : <button type="button" disabled={travado} onClick={() => abrir(a)} className="rounded-full border border-line px-3 py-1 text-xs">Revisar</button>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!travado && revisadas < revisaveis.length && <button type="button" onClick={revisarTodos} className="mt-3 text-xs underline">Marcar os itens restantes como revisados, sem ajuste</button>}
      </Cartao>

      <Cartao titulo="Metodologia, critérios e parecer">
        <div className="space-y-3 text-sm">
          <label className="block">Metodologia (questionário e métodos qualitativos usados)<textarea disabled={travado} rows={2} value={t.metodologia} onChange={(e) => setTexto({ ...t, metodologia: e.target.value })} placeholder="Ex.: questionário SENSUS-FPT-v1; 2 grupos focais com Produção e Atendimento; observação do posto; dados de afastamento" className={ENTRADA} /></label>
          <label className="block">Critérios de avaliação e tomada de decisão (em branco usa o padrão do Sensus)<textarea disabled={travado} rows={2} value={t.criterios} onChange={(e) => setTexto({ ...t, criterios: e.target.value })} className={ENTRADA} /></label>
          <label className="block">Parecer técnico geral (mínimo de 40 caracteres)<textarea disabled={travado} rows={6} value={t.parecer} onChange={(e) => setTexto({ ...t, parecer: e.target.value })} className={ENTRADA} /></label>
          {!travado && (
            <AssistenteParecer
              resultados={dados.aval.map(paraResultado)}
              contexto={{
                empresa: dados.tenant.nome_fantasia ?? dados.tenant.razao_social,
                campanha: dados.camp.titulo,
                respondentes: dados.aval.find((a) => a.escopo === "EMPRESA")?.n_respondentes ?? 0,
                trabalhadores: dados.ghes.reduce((s, g) => s + g.total_colaboradores_ativos, 0),
                setoresAgrupados: new Set(dados.aval.filter((a) => a.escopo === "AGRUPADO" || a.escopo === "DEMAIS_SETORES").flatMap((a) => a.ghes_incluidos)).size,
              }}
              onUsar={(texto) => setTexto({ ...t, parecer: texto })}
            />
          )}
          {!travado && texto && <button type="button" onClick={salvarTexto} className="rounded-full border border-line px-4 py-2">Salvar rascunho</button>}
        </div>
      </Cartao>

      {!travado && (
        <Cartao titulo="Assinatura">
          <p className="text-sm text-muted">O Sensus gera o PDF do inventário, calcula o SHA-256, guarda o arquivo no armazenamento protegido e trava a versão. Assinatura por {perfil?.nome}, CRP {perfil?.crp_registro ?? "não cadastrado"}.</p>
          <button type="button" disabled={!podeAssinar || assinando} onClick={assinar} className="btn mt-3 disabled:opacity-40">{assinando ? "Gerando e assinando…" : "Validar e assinar o inventário"}</button>
          {!podeAssinar && <p className="mt-2 text-xs text-muted">Para assinar: todos os itens revisados ({revisadas}/{revisaveis.length}) e parecer geral com pelo menos 40 caracteres.</p>}
        </Cartao>
      )}
    </main>
  );
}
