"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Aviso, Cartao, ROTULO_ALERTA, SeloNivel } from "@/components/ui";
import { useDemo } from "@/lib/demo/estado";
import { EMPRESA_DEMO, FILA_DEMO } from "@/lib/demo/gerador";
import { dimPorId } from "@/lib/instrumento";
import { nivelPorScore, resolverCriterios } from "@/lib/risco";

const crit = resolverCriterios();
const STATUS: Record<string, string> = { EM_ANALISE_CLINICA: "Aguardando revisão", EM_COLETA: "Em coleta", VALIDADO_E_ASSINADO: "Assinado" };
const STATUS_ACOLHIMENTO = ["NOVA", "EM_TRIAGEM", "AGENDADA", "ATENDIDA", "ENCAMINHADA", "ENCERRADA"];

export default function PortalClinica() {
  const demo = useDemo();
  const { resultados, saida, estado, chave } = demo;
  const [aba, setAba] = useState<"auditoria" | "acolhimento">("auditoria");
  const grupos = useMemo(() => [...new Map(resultados.filter((r) => r.grupo.escopo !== "EMPRESA").map((r) => [r.grupo.chave, r.grupo])).values()], [resultados]);
  const [grupoSel, setGrupoSel] = useState(grupos[0]?.chave ?? "");
  const [editando, setEditando] = useState<string | null>(null);
  const [rascunho, setRascunho] = useState({ probabilidade: 3, severidade: 3, justificativa: "" });
  const [nome, setNome] = useState("Psicóloga Demonstração");
  const [crp, setCrp] = useState("12/00000");

  const linhas = resultados.filter((r) => r.grupo.chave === grupoSel).sort((a, b) => (dimPorId.get(a.dimensaoId)?.ordem ?? 0) - (dimPorId.get(b.dimensaoId)?.ordem ?? 0));
  const todas = resultados.filter((r) => r.grupo.escopo !== "EMPRESA");
  const revisadas = todas.filter((r) => estado.revisadas[chave(r)]).length;
  const assinado = !!estado.assinatura;
  const podeAssinar = !assinado && revisadas === todas.length && estado.parecerGeral.trim().length >= 40 && /^\d{2}\/\d{3,6}$/.test(crp) && nome.trim().length > 3;
  const novos = estado.acolhimentos.filter((a) => a.status === "NOVA").length;

  function abrirEdicao(k: string, p: number, s: number) {
    const a = estado.ajustes[k];
    setRascunho(a ?? { probabilidade: p, severidade: s, justificativa: "" });
    setEditando(k);
  }

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      <div>
        <p className="text-sm text-muted">{EMPRESA_DEMO.clinica} · backoffice clínico</p>
        <h1 className="text-2xl sm:text-3xl">Portal do psicólogo</h1>
      </div>

      <Cartao titulo="Fila de empresas">
        <ul className="divide-y divide-[var(--line)]">
          {FILA_DEMO.map((f) => (
            <li key={f.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
              <span><b>{f.nome}</b><span className="block text-xs text-muted">{f.respondentes} respondentes · prazo {f.prazo}</span></span>
              <span className="rounded-full bg-surface2 px-3 py-1 text-xs font-semibold">{f.id === "demo" && assinado ? "Assinado" : STATUS[f.status]}</span>
            </li>
          ))}
        </ul>
      </Cartao>

      <div className="flex gap-2" role="tablist">
        {([["auditoria", "Auditoria e assinatura"], ["acolhimento", `Canal de escuta${novos ? ` (${novos})` : ""}`]] as const).map(([id, rot]) => (
          <button key={id} role="tab" aria-selected={aba === id} type="button" onClick={() => setAba(id)} className="rounded-full px-4 py-2 text-sm font-semibold"
            style={{ background: aba === id ? "var(--acc-soft)" : "var(--surface2)", color: aba === id ? "var(--acc-ink)" : "var(--muted)" }}>{rot}</button>
        ))}
      </div>

      {aba === "auditoria" && (
        <>
          {assinado && <Aviso>Inventário assinado em {estado.assinatura!.em}. A classificação está travada: para mudar, é preciso revogar e gerar nova versão.</Aviso>}
          <Cartao
            titulo={`Auditoria: ${EMPRESA_DEMO.nome}`}
            acao={
              <select value={grupoSel} onChange={(e) => { setGrupoSel(e.target.value); setEditando(null); }} className="rounded-lg border border-line bg-surface px-3 py-2 text-sm">
                {grupos.map((g) => <option key={g.chave} value={g.chave}>{g.rotulo} ({g.nRespondentes})</option>)}
              </select>
            }
          >
            <p className="mb-3 text-sm text-muted">
              Revise cada fator. Ajustes de probabilidade ou severidade exigem justificativa técnica (mínimo de 20 caracteres), a partir da análise qualitativa: entrevistas, grupos, observação, indicadores de afastamento. Progresso: <b className="font-mono text-ink">{revisadas}/{todas.length}</b> revisados.
              {saida.suprimidosPorDimensao.length > 0 && " Como psicólogo, você também pode ver as respostas brutas no sistema real; o RH nunca as vê."}
            </p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-sm">
                <thead className="text-left text-xs text-muted">
                  <tr><th className="py-2">Fator</th><th>Média</th><th>Alta exp.</th><th>P×S</th><th>Nível</th><th>Alertas</th><th className="text-right">Revisão</th></tr>
                </thead>
                <tbody>
                  {linhas.map((r) => {
                    const k = chave(r);
                    const d = dimPorId.get(r.dimensaoId);
                    const ajustado = !!estado.ajustes[k];
                    return (
                      <tr key={k} className="border-t border-line align-top">
                        <td className="py-2.5 pr-2">
                          <b>{d?.nome}</b>
                          {d?.tipo === "INDICADOR_SAUDE" && <span className="ml-1 text-xs text-muted">(indicador)</span>}
                          {editando === k && (
                            <div className="mt-3 space-y-2 rounded-lg bg-surface2 p-3">
                              <div className="flex flex-wrap gap-3">
                                {(["probabilidade", "severidade"] as const).map((campo) => (
                                  <label key={campo} className="text-xs">
                                    {campo === "probabilidade" ? "Probabilidade" : "Severidade"}
                                    <select value={rascunho[campo]} onChange={(e) => setRascunho({ ...rascunho, [campo]: Number(e.target.value) })} className="ml-2 rounded border border-line bg-surface px-2 py-1">
                                      {[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}
                                    </select>
                                  </label>
                                ))}
                                <SeloNivel nivel={nivelPorScore(rascunho.probabilidade * rascunho.severidade, crit)} />
                              </div>
                              <textarea placeholder="Justificativa técnica do ajuste" rows={2} value={rascunho.justificativa} onChange={(e) => setRascunho({ ...rascunho, justificativa: e.target.value })} className="w-full rounded border border-line bg-surface px-2 py-1 text-xs" />
                              <textarea placeholder="Parecer sobre este fator (opcional)" rows={2} defaultValue={estado.pareceres[k] ?? ""} onBlur={(e) => demo.definirParecer(k, e.target.value)} className="w-full rounded border border-line bg-surface px-2 py-1 text-xs" />
                              <div className="flex flex-wrap gap-2">
                                <button type="button" className="btn px-3 py-1.5 text-xs" disabled={(rascunho.probabilidade !== r.probabilidadeCalculada || rascunho.severidade !== r.severidadeCalculada) && rascunho.justificativa.trim().length < 20}
                                  onClick={() => {
                                    const mudou = rascunho.probabilidade !== r.probabilidadeCalculada || rascunho.severidade !== r.severidadeCalculada;
                                    demo.ajustar(k, mudou ? rascunho : null);
                                    demo.marcarRevisada(k, true);
                                    setEditando(null);
                                  }}>Salvar revisão</button>
                                <button type="button" className="rounded-full border border-line px-3 py-1.5 text-xs" onClick={() => setEditando(null)}>Cancelar</button>
                              </div>
                              {(rascunho.probabilidade !== r.probabilidadeCalculada || rascunho.severidade !== r.severidadeCalculada) && rascunho.justificativa.trim().length < 20 && (
                                <p className="text-xs" style={{ color: "var(--risco-alto)" }}>Escreva a justificativa (mínimo de 20 caracteres) para salvar o ajuste.</p>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="font-mono">{r.mediaScore.toFixed(2)}</td>
                        <td className="font-mono">{r.prevalenciaAlta.toFixed(0)}%</td>
                        <td className="font-mono">
                          {r.probabilidade}×{r.severidade}
                          {ajustado && <span className="block text-[10px] text-muted">calc. {r.probabilidadeCalculada}×{r.severidadeCalculada}</span>}
                        </td>
                        <td><SeloNivel nivel={r.nivelRisco} /></td>
                        <td className="text-xs text-muted">{r.alertas.filter((a) => a !== "RESULTADO_AGRUPADO").map((a) => ROTULO_ALERTA[a]).join(", ") || "—"}</td>
                        <td className="text-right">
                          {estado.revisadas[k] ? (
                            <button type="button" disabled={assinado} onClick={() => abrirEdicao(k, r.probabilidade, r.severidade)} className="text-xs font-bold" style={{ color: "var(--risco-baixo)" }}>✓ Revisado</button>
                          ) : (
                            <button type="button" disabled={assinado} onClick={() => abrirEdicao(k, r.probabilidadeCalculada, r.severidadeCalculada)} className="rounded-full border border-line px-3 py-1 text-xs hover:border-acc">Revisar</button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {!assinado && (
              <button type="button" className="mt-3 text-xs text-muted underline" onClick={() => todas.forEach((r) => demo.marcarRevisada(chave(r), true))}>
                Atalho da demonstração: marcar todos como revisados sem ajuste
              </button>
            )}
          </Cartao>

          <Cartao titulo="Parecer técnico e assinatura">
            <label className="block text-sm">
              Parecer geral (mínimo de 40 caracteres)
              <textarea rows={5} disabled={assinado} value={estado.parecerGeral} onChange={(e) => demo.definirParecerGeral(e.target.value)}
                placeholder="Ex.: A análise quantitativa, somada aos grupos focais com Produção e Atendimento, confirma sobrecarga e exigências emocionais elevadas..."
                className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2" />
            </label>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="text-sm">Nome do psicólogo responsável<input disabled={assinado} value={nome} onChange={(e) => setNome(e.target.value)} className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2" /></label>
              <label className="text-sm">CRP (região/número)<input disabled={assinado} value={crp} onChange={(e) => setCrp(e.target.value)} className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 font-mono" /></label>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              {!assinado ? (
                <>
                  <button type="button" disabled={!podeAssinar} onClick={() => demo.assinar(nome, crp)} className="btn disabled:opacity-40">Validar e assinar o inventário</button>
                  <Link href="/demo/inventario" className="text-sm underline">Ver minuta</Link>
                  {!podeAssinar && <span className="text-xs text-muted">Para assinar: todos os fatores revisados ({revisadas}/{todas.length}), parecer geral e CRP no formato 12/34567.</span>}
                </>
              ) : (
                <>
                  <Link href="/demo/inventario" className="btn">Abrir inventário assinado</Link>
                  <button type="button" onClick={() => { if (confirm("Revogar a assinatura? O RH perde o acesso ao documento até a nova assinatura.")) demo.revogar(); }} className="rounded-full border border-line px-4 py-2 text-sm">Revogar e gerar nova versão</button>
                </>
              )}
            </div>
            <p className="mt-3 text-xs text-muted">Na demonstração, a assinatura registra nome, CRP, data e o SHA-256 do conteúdo. Em produção, o PDF é gravado no armazenamento da clínica e o banco trava a versão; a assinatura ICP-Brasil está prevista.</p>
          </Cartao>
        </>
      )}

      {aba === "acolhimento" && (
        <Cartao titulo="Canal de escuta">
          <p className="mb-3 text-sm text-muted">Visível apenas para psicólogos da clínica. Nem a empresa nem a Sagitas têm acesso. Os pedidos não têm ligação com as respostas do questionário.</p>
          <ul className="space-y-3">
            {estado.acolhimentos.map((a) => (
              <li key={a.id} className="rounded-xl bg-surface2 p-4 text-sm">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <span><b>{a.nome}</b><span className="block text-xs text-muted">{a.contato} · {a.criado}</span></span>
                  <select value={a.status} onChange={(e) => demo.atualizarAcolhimento(a.id, e.target.value)} className="rounded-lg border border-line bg-surface px-2 py-1 text-xs">
                    {STATUS_ACOLHIMENTO.map((s) => <option key={s} value={s}>{s.replace("_", " ").toLowerCase()}</option>)}
                  </select>
                </div>
                {a.motivo && <p className="mt-2">{a.motivo}</p>}
              </li>
            ))}
          </ul>
        </Cartao>
      )}
    </main>
  );
}
