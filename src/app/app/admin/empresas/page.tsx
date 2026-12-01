"use client";

import { useState } from "react";
import { Aviso, Cartao } from "@/components/ui";
import { msgErro, useAuth } from "@/lib/auth";
import { ENTRADA, ok, useCarga, type Clinica, type Tenant } from "@/lib/dados";
import { CabecalhoPagina } from "@/components/Shell";

const vazio = { razao_social: "", nome_fantasia: "", cnpj: "", cnae: "", grau_risco: "2", clinica_parceira_id: "", plano_id: "" };

export default function Empresas() {
  const { sb } = useAuth();
  const { dados, recarregar } = useCarga(async () => {
    const [t, c, p] = await Promise.all([
      sb.from("tenants").select("*").order("razao_social"),
      sb.from("clinicas_parceiras").select("*").order("razao_social"),
      sb.from("planos").select("id,nome").order("nome"),
    ]);
    return { tenants: ok(t) as Tenant[], clinicas: ok(c) as Clinica[], planos: ok(p) as { id: string; nome: string }[] };
  }, [sb]);
  const [f, setF] = useState(vazio);
  const [msg, setMsg] = useState<string | null>(null);

  async function criar(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const { error } = await sb.from("tenants").insert({
      razao_social: f.razao_social.trim(),
      nome_fantasia: f.nome_fantasia.trim() || null,
      cnpj: f.cnpj.replace(/\D/g, ""),
      cnae: f.cnae.replace(/\D/g, ""),
      grau_risco: Number(f.grau_risco),
      clinica_parceira_id: f.clinica_parceira_id || null,
      plano_id: f.plano_id || null,
    });
    if (error) return setMsg(msgErro(error));
    setF(vazio);
    recarregar();
  }

  async function alternar(t: Tenant) {
    const { error } = await sb.from("tenants").update({ plano_ativo: !t.plano_ativo }).eq("id", t.id);
    if (error) setMsg(msgErro(error));
    recarregar();
  }

  async function trocarClinica(t: Tenant, clinica: string) {
    const { error } = await sb.from("tenants").update({ clinica_parceira_id: clinica || null }).eq("id", t.id);
    if (error) setMsg(msgErro(error));
    recarregar();
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <CabecalhoPagina grupo="Administração" titulo="Empresas clientes" />
      <Cartao titulo="Nova empresa">
        <form onSubmit={criar} className="grid gap-3 sm:grid-cols-3">
          <label className="text-sm sm:col-span-2">Razão social<input required value={f.razao_social} onChange={(e) => setF({ ...f, razao_social: e.target.value })} className={ENTRADA} /></label>
          <label className="text-sm">Nome fantasia<input value={f.nome_fantasia} onChange={(e) => setF({ ...f, nome_fantasia: e.target.value })} className={ENTRADA} /></label>
          <label className="text-sm">CNPJ<input required value={f.cnpj} onChange={(e) => setF({ ...f, cnpj: e.target.value })} placeholder="00.000.000/0000-00" className={ENTRADA} /></label>
          <label className="text-sm">CNAE (7 dígitos)<input required value={f.cnae} onChange={(e) => setF({ ...f, cnae: e.target.value })} placeholder="4711-3/01" className={ENTRADA} /></label>
          <label className="text-sm">Grau de risco (NR-4)
            <select value={f.grau_risco} onChange={(e) => setF({ ...f, grau_risco: e.target.value })} className={ENTRADA}>{[1, 2, 3, 4].map((g) => <option key={g}>{g}</option>)}</select>
          </label>
          <label className="text-sm">Clínica parceira
            <select value={f.clinica_parceira_id} onChange={(e) => setF({ ...f, clinica_parceira_id: e.target.value })} className={ENTRADA}>
              <option value="">Sem clínica</option>
              {dados?.clinicas.map((c) => <option key={c.id} value={c.id}>{c.nome_fantasia ?? c.razao_social}</option>)}
            </select>
          </label>
          <label className="text-sm">Plano
            <select value={f.plano_id} onChange={(e) => setF({ ...f, plano_id: e.target.value })} className={ENTRADA}>
              <option value="">—</option>
              {dados?.planos.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
            </select>
          </label>
          <div className="flex items-end"><button className="btn text-sm">Cadastrar</button></div>
        </form>
        {msg && <p className="mt-3 text-sm" style={{ color: "var(--risco-critico)" }}>{msg}</p>}
      </Cartao>
      {dados && dados.tenants.length === 0 && <Aviso>Nenhuma empresa cadastrada.</Aviso>}
      <div className="grid gap-3">
        {dados?.tenants.map((t) => (
          <div key={t.id} className="card flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
            <span>
              <b>{t.nome_fantasia ?? t.razao_social}</b>
              <span className="block text-xs text-muted">{t.razao_social} · CNPJ {t.cnpj} · CNAE {t.cnae} · grau {t.grau_risco} · código de acolhimento {t.codigo_acolhimento}</span>
            </span>
            <span className="flex flex-wrap items-center gap-2">
              <select value={t.clinica_parceira_id ?? ""} onChange={(e) => trocarClinica(t, e.target.value)} className="rounded-lg border border-line bg-bg px-2 py-1.5 text-xs">
                <option value="">Sem clínica</option>
                {dados.clinicas.map((c) => <option key={c.id} value={c.id}>{c.nome_fantasia ?? c.razao_social}</option>)}
              </select>
              <button type="button" onClick={() => alternar(t)} className="rounded-full border border-line px-3 py-1.5 text-xs">{t.plano_ativo ? "Ativa · suspender" : "Suspensa · reativar"}</button>
            </span>
          </div>
        ))}
      </div>
    </main>
  );
}
