"use client";

import { useState } from "react";
import { Aviso, Cartao } from "@/components/ui";
import { msgErro, useAuth } from "@/lib/auth";
import { ENTRADA, ok, useCarga, type Clinica } from "@/lib/dados";
import { CabecalhoPagina } from "@/components/Shell";

export default function Clinicas() {
  const { sb } = useAuth();
  const { dados, recarregar } = useCarga(async () => ok(await sb.from("clinicas_parceiras").select("*").order("razao_social")) as Clinica[], [sb]);
  const [f, setF] = useState({ razao_social: "", nome_fantasia: "", cnpj: "", registro_crp_pj: "", email_contato: "", telefone_contato: "" });
  const [msg, setMsg] = useState<string | null>(null);

  async function criar(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const { error } = await sb.from("clinicas_parceiras").insert({ ...f, cnpj: f.cnpj.replace(/\D/g, ""), nome_fantasia: f.nome_fantasia || null });
    if (error) return setMsg(msgErro(error));
    setF({ razao_social: "", nome_fantasia: "", cnpj: "", registro_crp_pj: "", email_contato: "", telefone_contato: "" });
    recarregar();
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <CabecalhoPagina grupo="Administração" titulo="Clínicas parceiras" />
      <Cartao titulo="Nova clínica">
        <form onSubmit={criar} className="grid gap-3 sm:grid-cols-3">
          <label className="text-sm sm:col-span-2">Razão social<input required value={f.razao_social} onChange={(e) => setF({ ...f, razao_social: e.target.value })} className={ENTRADA} /></label>
          <label className="text-sm">Nome fantasia<input value={f.nome_fantasia} onChange={(e) => setF({ ...f, nome_fantasia: e.target.value })} className={ENTRADA} /></label>
          <label className="text-sm">CNPJ<input required value={f.cnpj} onChange={(e) => setF({ ...f, cnpj: e.target.value })} className={ENTRADA} /></label>
          <label className="text-sm">Registro da PJ no CRP<input value={f.registro_crp_pj} onChange={(e) => setF({ ...f, registro_crp_pj: e.target.value })} className={ENTRADA} /></label>
          <label className="text-sm">E-mail<input type="email" value={f.email_contato} onChange={(e) => setF({ ...f, email_contato: e.target.value })} className={ENTRADA} /></label>
          <label className="text-sm">Telefone<input value={f.telefone_contato} onChange={(e) => setF({ ...f, telefone_contato: e.target.value })} className={ENTRADA} /></label>
          <div className="flex items-end"><button className="btn text-sm">Cadastrar</button></div>
        </form>
        {msg && <p className="mt-3 text-sm" style={{ color: "var(--risco-critico)" }}>{msg}</p>}
      </Cartao>
      {dados && dados.length === 0 && <Aviso>Nenhuma clínica cadastrada.</Aviso>}
      <ul className="grid gap-3">
        {dados?.map((c) => (
          <li key={c.id} className="card p-4 text-sm"><b>{c.nome_fantasia ?? c.razao_social}</b><span className="block text-xs text-muted">{c.razao_social} · CNPJ {c.cnpj}</span></li>
        ))}
      </ul>
    </main>
  );
}
