"use client";

import { useMemo, useState } from "react";
import { Checklist } from "@/components/Checklist";
import { Aviso, Cartao } from "@/components/ui";
import { msgErro, useAuth } from "@/lib/auth";
import { ENTRADA, dataBR, ok, useCarga, type AvaliacaoLinha, type Inventario, type PlanoAcao } from "@/lib/dados";
import { checklistNR1 } from "@/lib/dossie";
import { dimPorId } from "@/lib/instrumento";
import { useEmpresa } from "../contexto";
import { CabecalhoPagina } from "@/components/Shell";

interface LinkDossie { id: string; destinatario: string | null; expira_em: string; revogado: boolean; acessos: number; created_at: string }

export default function Dossie() {
  const { sb } = useAuth();
  const { tenant, ghes, campanhas } = useEmpresa();
  const completas = campanhas.filter((c) => c.tipo === "COMPLETA" && (c.status === "EM_ANALISE_CLINICA" || c.status === "VALIDADO_E_ASSINADO"));
  const { dados, recarregar } = useCarga(async () => {
    const ultima = completas[0];
    const [inv, aval, planos, part, links] = await Promise.all([
      ultima ? sb.from("inventarios_risco").select("*").eq("campanha_id", ultima.id).maybeSingle() : Promise.resolve({ data: null, error: null }),
      ultima ? sb.from("avaliacoes_risco_consolidadas").select("*").eq("campanha_id", ultima.id) : Promise.resolve({ data: [], error: null }),
      sb.from("planos_acao").select("*").eq("tenant_id", tenant.id),
      sb.from("registros_participacao").select("tipo,data_registro").eq("tenant_id", tenant.id).order("data_registro", { ascending: false }),
      sb.from("dossie_links").select("id,destinatario,expira_em,revogado,acessos,created_at").eq("tenant_id", tenant.id).order("created_at", { ascending: false }),
    ]);
    return {
      inv: (inv.data as Inventario) ?? null, aval: ok(aval) as AvaliacaoLinha[], planos: ok(planos) as PlanoAcao[],
      part: ok(part) as { tipo: string; data_registro: string }[], links: ok(links) as LinkDossie[],
    };
  }, [sb, tenant.id, completas[0]?.id]);

  const itens = useMemo(() => {
    if (!dados) return [];
    const altos = dados.aval.filter((a) => a.escopo !== "EMPRESA" && dimPorId.get(a.dimensao_id)?.tipo === "FATOR_RISCO" && a.nivel_risco !== "BAIXO");
    const pulso = campanhas.filter((c) => c.tipo === "PULSO" && c.status !== "RASCUNHO" && c.status !== "CANCELADA")[0];
    return checklistNR1({
      ghes,
      avaliacaoConsolidada: dados.aval.length > 0,
      inventario: dados.inv,
      riscosAltos: altos.map((a) => ({ id: a.id, temAcao: dados.planos.some((p) => p.avaliacao_risco_id === a.id) })),
      planos: dados.planos,
      participacao: dados.part,
      canalEscutaAtivo: tenant.plano_ativo,
      ultimoPulso: pulso?.data_inicio ?? null,
    });
  }, [dados, ghes, campanhas, tenant.plano_ativo]);

  const [f, setF] = useState({ dias: "7", dest: "" });
  const [novo, setNovo] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  async function gerar(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const { data, error } = await sb.rpc("criar_link_dossie", { p_tenant: tenant.id, p_dias: Number(f.dias), p_destinatario: f.dest || null });
    if (error) return setMsg(msgErro(error));
    setNovo(`${location.origin}/dossie/${data}`);
    recarregar();
  }
  async function revogar(id: string) {
    const { error } = await sb.from("dossie_links").update({ revogado: true }).eq("id", id);
    if (error) setMsg(msgErro(error));
    recarregar();
  }

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <CabecalhoPagina grupo="Gestão do risco" titulo="Dossiê do Auditor" descricao={<>Tudo o que a fiscalização costuma pedir, num pacote só: caracterização dos setores, avaliação, inventário assinado, plano com evidências e eficácia, participação dos trabalhadores e trilha de auditoria.</>} />
      <Cartao titulo="Checklist da NR-1 para riscos psicossociais">{dados ? <Checklist itens={itens} /> : <p className="text-sm text-muted">Carregando…</p>}</Cartao>
      <Cartao titulo="Link seguro para auditor, perito ou cliente">
        <p className="mb-3 text-sm text-muted">O link abre o dossiê só para leitura, expira sozinho (até 30 dias) e cada acesso fica registrado na trilha de auditoria. Não inclui respostas individuais, convites nem pedidos de acolhimento.</p>
        <form onSubmit={gerar} className="grid gap-3 sm:grid-cols-[1fr_8rem_auto]">
          <input value={f.dest} onChange={(e) => setF({ ...f, dest: e.target.value })} placeholder="Para quem (ex.: Auditor fiscal do trabalho)" className={ENTRADA} />
          <select value={f.dias} onChange={(e) => setF({ ...f, dias: e.target.value })} className={ENTRADA}>{[1, 7, 15, 30].map((d) => <option key={d} value={d}>{d} dia(s)</option>)}</select>
          <button className="btn text-sm">Gerar link</button>
        </form>
        {novo && (
          <div className="mt-3 rounded-lg bg-surface2 p-3 text-sm">
            <p className="font-semibold">Copie agora: o link não aparece de novo.</p>
            <p className="break-all font-mono text-xs">{novo}</p>
            <div className="mt-2 flex gap-3"><button type="button" onClick={() => navigator.clipboard.writeText(novo)} className="underline">Copiar</button><a href={novo} target="_blank" rel="noopener" className="underline">Abrir</a></div>
          </div>
        )}
        {msg && <Aviso tom="alerta">{msg}</Aviso>}
        {dados && dados.links.length > 0 && (
          <table className="mt-4 w-full text-sm">
            <thead className="text-left text-xs text-muted"><tr><th className="py-1">Para</th><th>Criado</th><th>Expira</th><th>Acessos</th><th /></tr></thead>
            <tbody>
              {dados.links.map((l) => {
                const vivo = !l.revogado && new Date(l.expira_em) > new Date();
                return (
                  <tr key={l.id} className="border-t border-line">
                    <td className="py-1.5">{l.destinatario ?? "—"}</td><td>{dataBR(l.created_at)}</td><td>{dataBR(l.expira_em)}</td><td className="font-mono">{l.acessos}</td>
                    <td className="text-right">{vivo ? <button type="button" onClick={() => revogar(l.id)} className="text-xs underline">Revogar</button> : <span className="text-xs text-muted">{l.revogado ? "revogado" : "expirado"}</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Cartao>
    </main>
  );
}
