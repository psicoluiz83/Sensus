"use client";

import { useState } from "react";
import { Aviso, Cartao } from "@/components/ui";
import { msgErro, useAuth } from "@/lib/auth";
import { ENTRADA, dataBR, ok, useCarga, type Tenant } from "@/lib/dados";
import { CabecalhoPagina } from "@/components/Shell";

interface Pedido { id: string; tenant_id: string; nome_colaborador: string; contato: string; motivo_breve: string | null; status_atendimento: string; psicologo_atribuido_id: string | null; anotacoes_clinicas: string | null; created_at: string }
const STATUS = ["NOVA", "EM_TRIAGEM", "AGENDADA", "ATENDIDA", "ENCAMINHADA", "ENCERRADA"];

/** Canal de escuta: visível apenas aos psicólogos da clínica vinculada. */
export default function Acolhimento() {
  const { sb, perfil } = useAuth();
  const { dados, recarregar } = useCarga(async () => {
    const [p, t] = await Promise.all([
      sb.from("solicitacoes_acolhimento").select("*").order("created_at", { ascending: false }),
      sb.from("tenants").select("id,razao_social,nome_fantasia"),
    ]);
    return { pedidos: ok(p) as Pedido[], tenants: ok(t) as Tenant[] };
  }, [sb]);
  const [notas, setNotas] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<string | null>(null);

  async function atualizar(p: Pedido, campos: Partial<Pedido>) {
    const { error } = await sb.from("solicitacoes_acolhimento").update(campos).eq("id", p.id);
    if (error) setMsg(msgErro(error));
    recarregar();
  }

  const abertos = dados?.pedidos.filter((p) => !["ATENDIDA", "ENCERRADA"].includes(p.status_atendimento)) ?? [];
  const fechados = dados?.pedidos.filter((p) => ["ATENDIDA", "ENCERRADA"].includes(p.status_atendimento)) ?? [];

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <CabecalhoPagina grupo="Atendimento" titulo="Canal de escuta" />
      <Aviso>Somente psicólogos da clínica veem estes pedidos. Eles não têm ligação com as respostas do questionário. Registre aqui apenas o necessário (Resolução CFP 01/2009); prontuário completo fica no sistema clínico da clínica.</Aviso>
      {msg && <Aviso tom="alerta">{msg}</Aviso>}
      {dados && abertos.length === 0 && <p className="text-sm text-muted">Nenhum pedido em aberto.</p>}
      {[...abertos, ...fechados].map((p) => {
        const t = dados!.tenants.find((x) => x.id === p.tenant_id);
        return (
          <Cartao key={p.id}>
            <div className="flex flex-wrap items-start justify-between gap-2 text-sm">
              <span><b>{p.nome_colaborador}</b><span className="block text-xs text-muted">{p.contato} · {t?.nome_fantasia ?? t?.razao_social} · {dataBR(p.created_at)}</span></span>
              <span className="flex flex-wrap gap-2">
                <select value={p.status_atendimento} onChange={(e) => atualizar(p, { status_atendimento: e.target.value })} className="rounded-lg border border-line bg-surface px-2 py-1 text-xs">
                  {STATUS.map((s) => <option key={s} value={s}>{s.replace("_", " ").toLowerCase()}</option>)}
                </select>
                {!p.psicologo_atribuido_id && <button type="button" onClick={() => atualizar(p, { psicologo_atribuido_id: perfil!.id, status_atendimento: p.status_atendimento === "NOVA" ? "EM_TRIAGEM" : p.status_atendimento })} className="rounded-full border border-line px-3 py-1 text-xs">Assumir</button>}
              </span>
            </div>
            {p.motivo_breve && <p className="mt-2 text-sm">“{p.motivo_breve}”</p>}
            <textarea rows={2} placeholder="Anotações mínimas do atendimento" value={notas[p.id] ?? p.anotacoes_clinicas ?? ""} onChange={(e) => setNotas({ ...notas, [p.id]: e.target.value })} className={`${ENTRADA} mt-2`} />
            {notas[p.id] !== undefined && <button type="button" onClick={() => atualizar(p, { anotacoes_clinicas: notas[p.id] })} className="mt-1 text-xs underline">Salvar anotação</button>}
          </Cartao>
        );
      })}
    </main>
  );
}
