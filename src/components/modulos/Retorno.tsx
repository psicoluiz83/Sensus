"use client";

import { useState } from "react";
import { CalendarClock, Plus } from "lucide-react";
import { Aviso, Cartao } from "@/components/ui";
import { dataBR, hoje } from "@/lib/dados";
import { STATUS_RETORNO, type Retorno, type StatusRetorno } from "@/lib/modulos";

const campo = "mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink";

/**
 * Sensus Retorno. Modo "empresa": RH encaminha e vê só os combinados de trabalho.
 * Modo "clinica": psicólogo conduz, registra acompanhamentos e observações clínicas.
 */
export function PainelRetorno({
  modo,
  retornos,
  onCriar,
  onAtualizar,
}: {
  modo: "empresa" | "clinica";
  retornos: Retorno[];
  onCriar?: (r: { nome_colaborador: string; setor: string; data_afastamento: string; data_retorno: string; adaptacoes: string }) => Promise<void>;
  onAtualizar?: (id: string, patch: Partial<Retorno>) => Promise<void>;
}) {
  const [novo, setNovo] = useState<null | { nome_colaborador: string; setor: string; data_afastamento: string; data_retorno: string; adaptacoes: string }>(null);
  const [selId, setSelId] = useState<string | null>(null);
  const ativos = retornos.filter((r) => r.status !== "CONCLUIDO");

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        {(["PLANEJADO", "EM_ACOMPANHAMENTO", "CONCLUIDO"] as StatusRetorno[]).map((s) => (
          <div key={s} className="card p-4"><div className="text-xs font-semibold uppercase tracking-wider text-muted">{STATUS_RETORNO[s]}</div><div className="mt-1 font-mono text-3xl font-semibold">{retornos.filter((r) => r.status === s).length}</div></div>
        ))}
      </div>

      <Cartao titulo={modo === "empresa" ? "Retornos acompanhados pela clínica" : "Planos de retorno"} acao={onCriar && !novo ? (
        <button type="button" onClick={() => setNovo({ nome_colaborador: "", setor: "", data_afastamento: "", data_retorno: hoje(), adaptacoes: "" })} className="btn px-4 py-2 text-sm"><Plus size={15} /> {modo === "empresa" ? "Encaminhar retorno" : "Novo plano"}</button>
      ) : undefined}>
        {novo && onCriar && (
          <div className="mb-5 space-y-3 rounded-xl bg-surface2 p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs text-muted">Nome do trabalhador<input value={novo.nome_colaborador} onChange={(e) => setNovo({ ...novo, nome_colaborador: e.target.value })} className={campo} /></label>
              <label className="text-xs text-muted">Setor<input value={novo.setor} onChange={(e) => setNovo({ ...novo, setor: e.target.value })} className={campo} /></label>
              <label className="text-xs text-muted">Início do afastamento<input type="date" value={novo.data_afastamento} onChange={(e) => setNovo({ ...novo, data_afastamento: e.target.value })} className={campo} /></label>
              <label className="text-xs text-muted">Data prevista de retorno<input type="date" value={novo.data_retorno} onChange={(e) => setNovo({ ...novo, data_retorno: e.target.value })} className={campo} /></label>
            </div>
            <label className="block text-xs text-muted">Combinados de trabalho propostos (jornada, tarefas, apoio da liderança)
              <textarea rows={3} value={novo.adaptacoes} onChange={(e) => setNovo({ ...novo, adaptacoes: e.target.value })} className={campo} placeholder="ex.: jornada de 6h nas duas primeiras semanas; sem atendimento ao público no primeiro mês; conversa semanal com a coordenação" />
            </label>
            {modo === "empresa" && <p className="text-xs text-muted">Não informe diagnóstico nem CID. A clínica entra em contato com o trabalhador e conduz o plano; o RH vê apenas os combinados de trabalho e a situação.</p>}
            <div className="flex gap-2">
              <button type="button" disabled={novo.nome_colaborador.trim().length < 3} className="btn text-sm" onClick={async () => { await onCriar(novo); setNovo(null); }}>Salvar</button>
              <button type="button" className="rounded-full border border-line px-4 py-2 text-sm" onClick={() => setNovo(null)}>Cancelar</button>
            </div>
          </div>
        )}
        {retornos.length === 0 ? <p className="text-sm text-muted">Nenhum retorno em acompanhamento.</p> : (
          <ul className="divide-y divide-[var(--line)]">
            {retornos.map((r) => (
              <li key={r.id} className="py-3">
                <button type="button" onClick={() => setSelId(selId === r.id ? null : r.id)} className="flex w-full flex-wrap items-center justify-between gap-2 text-left text-sm">
                  <span><b>{r.nome_colaborador}</b> <span className="text-muted">· {r.setor ?? "sem setor"}</span>
                    <span className="block text-xs text-muted">Retorno em {dataBR(r.data_retorno)}{r.proximo_contato ? ` · próximo contato ${dataBR(r.proximo_contato)}` : ""}</span></span>
                  <span className="rounded-full bg-surface2 px-3 py-1 text-xs font-semibold">{STATUS_RETORNO[r.status]}</span>
                </button>
                {selId === r.id && <Detalhe r={r} modo={modo} onAtualizar={onAtualizar} />}
              </li>
            ))}
          </ul>
        )}
      </Cartao>
      {modo === "empresa" && ativos.some((r) => r.proximo_contato && r.proximo_contato < hoje()) && <Aviso tom="alerta">Há retornos com contato de acompanhamento atrasado. A clínica foi sinalizada.</Aviso>}
    </div>
  );
}

function Detalhe({ r, modo, onAtualizar }: { r: Retorno; modo: "empresa" | "clinica"; onAtualizar?: (id: string, p: Partial<Retorno>) => Promise<void> }) {
  const [f, setF] = useState({ adaptacoes: r.adaptacoes ?? "", observacoes_clinicas: r.observacoes_clinicas ?? "", proximo_contato: r.proximo_contato ?? "", status: r.status });
  const [nota, setNota] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  if (modo === "empresa")
    return (
      <div className="mt-3 rounded-xl bg-surface2 p-4 text-sm">
        <b className="text-xs uppercase tracking-wider text-muted">Combinados de trabalho</b>
        <p className="mt-1 whitespace-pre-wrap">{r.adaptacoes || "A clínica ainda não registrou os combinados."}</p>
      </div>
    );
  return (
    <div className="mt-3 space-y-3 rounded-xl bg-surface2 p-4 text-sm">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs text-muted">Situação<select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value as StatusRetorno })} className={campo}>{Object.entries(STATUS_RETORNO).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className="text-xs text-muted">Próximo contato<input type="date" value={f.proximo_contato} onChange={(e) => setF({ ...f, proximo_contato: e.target.value })} className={campo} /></label>
      </div>
      <label className="block text-xs text-muted">Combinados de trabalho (visível ao RH)<textarea rows={2} value={f.adaptacoes} onChange={(e) => setF({ ...f, adaptacoes: e.target.value })} className={campo} /></label>
      <label className="block text-xs text-muted">Observações clínicas (só a clínica vê)<textarea rows={3} value={f.observacoes_clinicas} onChange={(e) => setF({ ...f, observacoes_clinicas: e.target.value })} className={campo} /></label>
      <div>
        <b className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-muted"><CalendarClock size={14} /> Acompanhamentos</b>
        <ul className="mt-1 space-y-1">{(r.acompanhamentos ?? []).map((a, i) => <li key={i}><span className="font-mono text-xs text-muted">{dataBR(a.data)}</span> {a.resumo}</li>)}</ul>
        <div className="mt-2 flex gap-2"><input value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Resumo do contato de hoje" className="flex-1 rounded-lg border border-line bg-surface px-3 py-2" /></div>
      </div>
      {msg && <p className="text-xs">{msg}</p>}
      <button type="button" className="btn text-sm" onClick={async () => {
        await onAtualizar?.(r.id, { ...f, proximo_contato: f.proximo_contato || null, acompanhamentos: nota.trim() ? [...(r.acompanhamentos ?? []), { data: hoje(), resumo: nota.trim() }] : r.acompanhamentos });
        setNota(""); setMsg("Plano atualizado.");
      }}>Salvar</button>
    </div>
  );
}
