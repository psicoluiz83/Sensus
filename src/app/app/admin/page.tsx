"use client";

import { useState } from "react";
import { Aviso, Cartao } from "@/components/ui";
import { msgErro, useAuth } from "@/lib/auth";
import { ENTRADA, dataBR, ok, useCarga, type Clinica, type Ghe, type Tenant } from "@/lib/dados";
import { CabecalhoPagina } from "@/components/Shell";

interface Solic {
  id: string; email: string; nome: string; perfil_desejado: string; organizacao: string | null; cnpj: string | null;
  crp: string | null; telefone: string | null; mensagem: string | null; status: string; created_at: string;
}

export default function Acessos() {
  const { sb } = useAuth();
  const { dados, recarregar, erro } = useCarga(async () => {
    const [s, t, c] = await Promise.all([
      sb.from("solicitacoes_acesso").select("*").order("created_at", { ascending: false }),
      sb.from("tenants").select("*").order("razao_social"),
      sb.from("clinicas_parceiras").select("*").order("razao_social"),
    ]);
    return { solic: ok(s) as Solic[], tenants: ok(t) as Tenant[], clinicas: ok(c) as Clinica[] };
  }, [sb]);
  const pend = dados?.solic.filter((s) => s.status === "PENDENTE") ?? [];
  const outras = dados?.solic.filter((s) => s.status !== "PENDENTE") ?? [];

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <CabecalhoPagina grupo="Administração" titulo="Solicitações de acesso" />
      {erro && <Aviso tom="alerta">{erro}</Aviso>}
      {dados && pend.length === 0 && <Aviso>Nenhuma solicitação pendente.</Aviso>}
      {dados && pend.map((s) => <Aprovar key={s.id} s={s} tenants={dados.tenants} clinicas={dados.clinicas} aoConcluir={recarregar} />)}
      {outras.length > 0 && (
        <Cartao titulo="Decididas">
          <ul className="divide-y divide-[var(--line)] text-sm">
            {outras.map((s) => (
              <li key={s.id} className="flex flex-wrap justify-between gap-2 py-2">
                <span>{s.nome} · {s.email} · {s.organizacao}</span>
                <span className="text-muted">{s.status === "APROVADA" ? "aprovada" : "recusada"} · {dataBR(s.created_at)}</span>
              </li>
            ))}
          </ul>
        </Cartao>
      )}
    </main>
  );
}

function Aprovar({ s, tenants, clinicas, aoConcluir }: { s: Solic; tenants: Tenant[]; clinicas: Clinica[]; aoConcluir: () => void }) {
  const { sb } = useAuth();
  const [role, setRole] = useState(s.perfil_desejado === "OUTRO" ? "GESTOR_RH" : s.perfil_desejado);
  const [tenant, setTenant] = useState(tenants.find((t) => t.cnpj === s.cnpj)?.id ?? "");
  const [clinica, setClinica] = useState(clinicas.find((c) => c.cnpj === s.cnpj)?.id ?? "");
  const [crp, setCrp] = useState(s.crp ?? "");
  const [ghes, setGhes] = useState<Ghe[]>([]);
  const [ghesSel, setGhesSel] = useState<string[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  async function escolherTenant(id: string) {
    setTenant(id);
    setGhesSel([]);
    if (id) setGhes(ok(await sb.from("ghes").select("*").eq("tenant_id", id).order("nome_setor")) as Ghe[]);
  }

  async function aprovar() {
    setMsg(null);
    const { error } = await sb.rpc("aprovar_acesso", {
      p_solicitacao: s.id,
      p_role: role,
      p_tenant: role === "PSICOLOGO" || role === "SUPER_ADMIN" ? null : tenant || null,
      p_clinica: role === "PSICOLOGO" ? clinica || null : null,
      p_crp: role === "PSICOLOGO" ? crp : null,
      p_ghes: role === "LIDER" ? ghesSel : [],
    });
    if (error) return setMsg(msgErro(error));
    aoConcluir();
  }
  async function recusar() {
    if (!confirm(`Recusar o acesso de ${s.nome}?`)) return;
    const { error } = await sb.rpc("recusar_acesso", { p_solicitacao: s.id });
    if (error) return setMsg(msgErro(error));
    aoConcluir();
  }

  return (
    <Cartao titulo={`${s.nome} · ${s.email}`}>
      <p className="text-sm text-muted">
        Pediu: <b>{s.perfil_desejado}</b> · {s.organizacao} {s.cnpj && `· CNPJ ${s.cnpj}`} {s.crp && `· CRP ${s.crp}`} {s.telefone && `· ${s.telefone}`} · {dataBR(s.created_at)}
      </p>
      {s.mensagem && <p className="mt-1 text-sm">“{s.mensagem}”</p>}
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <label className="text-sm">Perfil
          <select value={role} onChange={(e) => setRole(e.target.value)} className={ENTRADA}>
            <option value="GESTOR_RH">Gestor RH / SST</option>
            <option value="LIDER">Liderança</option>
            <option value="PSICOLOGO">Psicólogo(a)</option>
            <option value="SUPER_ADMIN">Super Admin</option>
          </select>
        </label>
        {(role === "GESTOR_RH" || role === "LIDER") && (
          <label className="text-sm">Empresa
            <select value={tenant} onChange={(e) => escolherTenant(e.target.value)} className={ENTRADA}>
              <option value="">Escolha…</option>
              {tenants.map((t) => <option key={t.id} value={t.id}>{t.nome_fantasia ?? t.razao_social}</option>)}
            </select>
          </label>
        )}
        {role === "PSICOLOGO" && (
          <>
            <label className="text-sm">Clínica
              <select value={clinica} onChange={(e) => setClinica(e.target.value)} className={ENTRADA}>
                <option value="">Escolha…</option>
                {clinicas.map((c) => <option key={c.id} value={c.id}>{c.nome_fantasia ?? c.razao_social}</option>)}
              </select>
            </label>
            <label className="text-sm">CRP
              <input value={crp} onChange={(e) => setCrp(e.target.value)} placeholder="12/34567" className={ENTRADA} />
            </label>
          </>
        )}
      </div>
      {role === "LIDER" && tenant && (
        <fieldset className="mt-3 text-sm">
          <legend className="mb-1 text-muted">Equipes (setores) que lidera</legend>
          <div className="flex flex-wrap gap-2">
            {ghes.map((g) => (
              <label key={g.id} className="flex items-center gap-1.5 rounded-full border border-line px-3 py-1">
                <input type="checkbox" checked={ghesSel.includes(g.id)} onChange={(e) => setGhesSel(e.target.checked ? [...ghesSel, g.id] : ghesSel.filter((x) => x !== g.id))} />
                {g.nome_setor}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {msg && <p className="mt-3 text-sm" style={{ color: "var(--risco-critico)" }}>{msg}</p>}
      <div className="mt-4 flex gap-2">
        <button type="button" onClick={aprovar} className="btn text-sm">Aprovar</button>
        <button type="button" onClick={recusar} className="rounded-full border border-line px-4 py-2 text-sm">Recusar</button>
      </div>
      <p className="mt-2 text-xs text-muted">Se a empresa ou a clínica ainda não existir, cadastre primeiro em Empresas ou Clínicas.</p>
    </Cartao>
  );
}
