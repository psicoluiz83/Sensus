"use client";

import Link from "next/link";
import { useState } from "react";
import { QR } from "@/components/QR";
import { Aviso, Cartao } from "@/components/ui";
import { msgErro, useAuth } from "@/lib/auth";
import { ENTRADA, STATUS_CAMPANHA, TIPO_CAMPANHA, dataBR, hoje, ok, somarDias, useCarga, type Campanha } from "@/lib/dados";
import { DIMENSOES } from "@/lib/instrumento";
import { useEmpresa } from "../contexto";
import { CabecalhoPagina } from "@/components/Shell";

interface Link_ { id: string; ghe_id: string; token: string | null; ativo: boolean; respostas_usadas: number; max_respostas: number }

export default function Campanhas() {
  const { sb } = useAuth();
  const { tenant, campanhas, ghes, recarregar } = useEmpresa();
  const [f, setF] = useState({ titulo: `Avaliação de riscos psicossociais ${new Date().getFullYear()}`, tipo: "COMPLETA", inicio: hoje(), fim: somarDias(21), dims: [] as string[] });
  const [msg, setMsg] = useState<string | null>(null);
  const [aberta, setAberta] = useState<string | null>(campanhas.find((c) => c.status === "EM_COLETA")?.id ?? null);

  async function criar(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (f.tipo === "PULSO" && (f.dims.length < 1 || f.dims.length > 6)) return setMsg("No pulso, escolha de 1 a 6 fatores.");
    if (ghes.filter((g) => g.ativo).length === 0) return setMsg("Cadastre os setores antes de criar a campanha.");
    const { data, error } = await sb.from("campanhas_avaliacao").insert({
      tenant_id: tenant.id, titulo: f.titulo, instrumento_base: "SENSUS-FPT-v1", data_inicio: f.inicio, data_fim: f.fim,
      status: "RASCUNHO", tipo: f.tipo, dimensoes: f.tipo === "PULSO" ? f.dims : null,
    }).select("id").single();
    if (error) return setMsg(msgErro(error));
    await recarregar();
    setAberta(data.id);
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <CabecalhoPagina grupo="Diagnóstico" titulo="Campanhas" />
      <Cartao titulo="Nova campanha">
        <form onSubmit={criar} className="grid gap-3 sm:grid-cols-4">
          <label className="text-sm sm:col-span-2">Título<input required value={f.titulo} onChange={(e) => setF({ ...f, titulo: e.target.value })} className={ENTRADA} /></label>
          <label className="text-sm">Início<input type="date" required value={f.inicio} onChange={(e) => setF({ ...f, inicio: e.target.value })} className={ENTRADA} /></label>
          <label className="text-sm">Fim<input type="date" required value={f.fim} onChange={(e) => setF({ ...f, fim: e.target.value })} className={ENTRADA} /></label>
          <fieldset className="text-sm sm:col-span-4">
            <legend className="mb-1">Tipo</legend>
            <div className="flex flex-wrap gap-2">
              {[["COMPLETA", "Avaliação completa (73 perguntas, com análise e assinatura da clínica)"], ["PULSO", "Pulso curto (até 6 fatores, resultado direto no painel)"]].map(([v, r]) => (
                <label key={v} className="flex items-center gap-2 rounded-xl border border-line px-3 py-2" style={{ borderColor: f.tipo === v ? "var(--sensus)" : undefined }}>
                  <input type="radio" checked={f.tipo === v} onChange={() => setF({ ...f, tipo: v })} /> {r}
                </label>
              ))}
            </div>
          </fieldset>
          {f.tipo === "PULSO" && (
            <fieldset className="text-sm sm:col-span-4">
              <legend className="mb-1">Fatores do pulso ({f.dims.length}/6)</legend>
              <div className="flex flex-wrap gap-2">
                {DIMENSOES.filter((d) => !d.pergunta_filtro).map((d) => (
                  <label key={d.id} className="flex items-center gap-1.5 rounded-full border border-line px-3 py-1">
                    <input type="checkbox" checked={f.dims.includes(d.id)} onChange={(e) => setF({ ...f, dims: e.target.checked ? [...f.dims, d.id] : f.dims.filter((x) => x !== d.id) })} />
                    {d.nome}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          <div className="sm:col-span-4"><button className="btn text-sm">Criar campanha</button></div>
        </form>
        {msg && <p className="mt-3 text-sm" style={{ color: "var(--risco-critico)" }}>{msg}</p>}
      </Cartao>

      {campanhas.length === 0 && <Aviso>Nenhuma campanha ainda.</Aviso>}
      {campanhas.map((c) => (
        <DetalheCampanha key={c.id} c={c} aberta={aberta === c.id} alternar={() => setAberta(aberta === c.id ? null : c.id)} />
      ))}
    </main>
  );
}

function DetalheCampanha({ c, aberta, alternar }: { c: Campanha; aberta: boolean; alternar: () => void }) {
  const { sb } = useAuth();
  const { tenant, ghes, recarregar } = useEmpresa();
  const { dados: links, recarregar: recLinks } = useCarga(async () => (aberta ? (ok(await sb.from("links_coleta").select("id,ghe_id,token,ativo,respostas_usadas,max_respostas").eq("campanha_id", c.id).eq("ativo", true)) as Link_[]) : []), [sb, c.id, aberta]);
  const [msg, setMsg] = useState<string | null>(null);
  const [gheConv, setGheConv] = useState("");
  const [contatos, setContatos] = useState("");
  const [gerados, setGerados] = useState<{ contato: string; token: string }[]>([]);
  const base = typeof window !== "undefined" ? location.origin : "https://sensus.sagitas.com.br";
  const alvo = ghes.filter((g) => g.ativo && (!c.ghes_alvo || c.ghes_alvo.includes(g.id)));
  const nomeEmpresa = tenant.nome_fantasia ?? tenant.razao_social;

  async function mudarStatus(status: Campanha["status"]) {
    setMsg(null);
    const { error } = await sb.from("campanhas_avaliacao").update({ status }).eq("id", c.id);
    if (error) return setMsg(msgErro(error));
    recarregar();
  }

  async function gerarLinks() {
    setMsg(null);
    for (const g of alvo) {
      if (links?.some((l) => l.ghe_id === g.id)) continue;
      const { error } = await sb.rpc("criar_link_coleta", { p_campanha: c.id, p_ghe: g.id, p_max: Math.max(10, Math.ceil(g.total_colaboradores_ativos * 1.5)) });
      if (error) return setMsg(msgErro(error));
    }
    recLinks();
  }

  async function gerarConvites() {
    setMsg(null);
    const lista = contatos.split(/[\n,;]+/).map((s) => s.trim()).filter(Boolean);
    if (!gheConv || lista.length === 0) return setMsg("Escolha o setor e informe ao menos um contato.");
    const { data, error } = await sb.rpc("criar_convites", { p_campanha: c.id, p_ghe: gheConv, p_contatos: lista, p_validade_dias: 30 });
    if (error) return setMsg(msgErro(error));
    setGerados(data as { contato: string; token: string }[]);
    setContatos("");
  }

  const mensagem = (url: string) =>
    `Olá! A ${nomeEmpresa} convida você a responder, de forma anônima, à pesquisa sobre condições de trabalho (NR-1). Ninguém da empresa verá suas respostas. Leva cerca de ${c.tipo === "COMPLETA" ? "12" : "3"} minutos: ${url}`;

  return (
    <section className="card p-5">
      <button type="button" onClick={alternar} className="flex w-full flex-wrap items-center justify-between gap-2 text-left">
        <span><b>{c.titulo}</b><span className="block text-xs text-muted">{TIPO_CAMPANHA[c.tipo]} · {dataBR(c.data_inicio)} a {dataBR(c.data_fim)}</span></span>
        <span className="rounded-full bg-surface2 px-3 py-1 text-xs font-semibold">{STATUS_CAMPANHA[c.status]} {aberta ? "▴" : "▾"}</span>
      </button>
      {aberta && (
        <div className="mt-4 space-y-5">
          <div className="flex flex-wrap gap-2 text-sm">
            {c.status === "RASCUNHO" && <button type="button" onClick={() => mudarStatus("EM_COLETA")} className="btn text-sm">Abrir a coleta</button>}
            {c.status === "EM_COLETA" && <button type="button" onClick={() => { if (confirm("Encerrar a coleta? Depois disso, os links param de aceitar respostas.")) mudarStatus("COLETA_ENCERRADA"); }} className="btn text-sm">Encerrar a coleta</button>}
            {c.status === "COLETA_ENCERRADA" && c.tipo === "COMPLETA" && <Aviso>Coleta encerrada. A clínica parceira já pode consolidar e analisar.</Aviso>}
            {c.tipo !== "COMPLETA" && (c.status === "EM_COLETA" || c.status === "COLETA_ENCERRADA") && <Link href="/app/empresa/pulsos" className="rounded-full border border-line px-4 py-2">Ver resultado</Link>}
            {(c.status === "RASCUNHO" || c.status === "EM_COLETA") && <button type="button" onClick={() => { if (confirm("Cancelar esta campanha?")) mudarStatus("CANCELADA"); }} className="rounded-full border border-line px-4 py-2">Cancelar</button>}
          </div>
          {msg && <p className="text-sm" style={{ color: "var(--risco-critico)" }}>{msg}</p>}

          {(c.status === "RASCUNHO" || c.status === "EM_COLETA") && (
            <>
              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm">QR Code coletivo por setor</h3>
                  <span className="flex gap-2">
                    <button type="button" onClick={gerarLinks} className="rounded-full border border-line px-3 py-1.5 text-xs">Gerar para todos os setores</button>
                    {(links?.length ?? 0) > 0 && <Link href={`/app/empresa/campanhas/${c.id}/cartazes`} className="rounded-full border border-line px-3 py-1.5 text-xs">Cartazes para imprimir</Link>}
                  </span>
                </div>
                <p className="mb-3 text-xs text-muted">Para afixar no setor ou abrir num tablet compartilhado. O link aceita várias respostas, até o limite do setor, e não identifica ninguém. {c.status === "RASCUNHO" && "Os links só funcionam depois de abrir a coleta."}</p>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {links?.map((l) => {
                    const g = ghes.find((x) => x.id === l.ghe_id);
                    const url = `${base}/r/${l.token}`;
                    return (
                      <div key={l.id} className="flex gap-3 rounded-xl bg-surface2 p-3 text-xs">
                        <QR texto={url} tamanho={84} rotulo={`QR Code do setor ${g?.nome_setor}`} />
                        <div className="min-w-0 space-y-1">
                          <b className="block text-sm">{g?.nome_setor}</b>
                          <span className="block text-muted">{l.respostas_usadas}/{l.max_respostas} usos</span>
                          <button type="button" onClick={() => navigator.clipboard.writeText(url)} className="underline">Copiar link</button>
                          <a href={`${url}?modo=tablet`} target="_blank" rel="noopener" className="block underline">Abrir no modo tablet</a>
                          <a href={`https://wa.me/?text=${encodeURIComponent(mensagem(url))}`} target="_blank" rel="noopener" className="block underline">Enviar ao grupo do WhatsApp</a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="mb-2 text-sm">Convites individuais (uso único)</h3>
                <p className="mb-2 text-xs text-muted">Cada contato recebe um link que vale uma vez. O sistema não registra quem respondeu: o convite é apagado no envio da resposta.</p>
                <div className="grid gap-2 sm:grid-cols-[14rem_1fr_auto]">
                  <select value={gheConv} onChange={(e) => setGheConv(e.target.value)} className={ENTRADA}>
                    <option value="">Setor…</option>
                    {alvo.map((g) => <option key={g.id} value={g.id}>{g.nome_setor}</option>)}
                  </select>
                  <textarea rows={2} value={contatos} onChange={(e) => setContatos(e.target.value)} placeholder="E-mails ou WhatsApp, um por linha" className={ENTRADA} />
                  <button type="button" onClick={gerarConvites} className="btn text-sm">Gerar convites</button>
                </div>
                {gerados.length > 0 && (
                  <div className="mt-3 rounded-xl bg-surface2 p-3">
                    <p className="mb-2 text-xs font-semibold">Envie agora: os links não ficam guardados e não aparecem de novo.</p>
                    <ul className="space-y-1.5 text-xs">
                      {gerados.map((g) => {
                        const url = `${base}/r/${g.token}`;
                        const tel = g.contato.replace(/\D/g, "");
                        const email = g.contato.includes("@");
                        return (
                          <li key={g.token} className="flex flex-wrap items-center gap-3">
                            <span className="min-w-40 font-mono">{g.contato}</span>
                            {email ? (
                              <a className="underline" href={`mailto:${g.contato}?subject=${encodeURIComponent("Pesquisa sobre condições de trabalho")}&body=${encodeURIComponent(mensagem(url))}`}>E-mail</a>
                            ) : (
                              <>
                                <a className="underline" target="_blank" rel="noopener" href={`https://wa.me/${tel.length <= 11 ? "55" + tel : tel}?text=${encodeURIComponent(mensagem(url))}`}>WhatsApp</a>
                                <a className="underline" href={`sms:${tel}?body=${encodeURIComponent(mensagem(url))}`}>SMS</a>
                              </>
                            )}
                            <button type="button" className="underline" onClick={() => navigator.clipboard.writeText(url)}>Copiar</button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
