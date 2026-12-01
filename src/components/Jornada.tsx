"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, BellRing, CheckCircle2, ChevronDown, Circle, CircleDashed, Lock, Scale } from "lucide-react";
import { montarJornada, progresso, type DadosJornada, type Etapa } from "@/lib/jornada";

const ICONE = {
  CONCLUIDA: { I: CheckCircle2, cor: "var(--risco-baixo)", rot: "Concluída" },
  ANDAMENTO: { I: CircleDashed, cor: "var(--risco-medio)", rot: "Em andamento" },
  PENDENTE: { I: Circle, cor: "var(--muted)", rot: "Pendente" },
} as const;

/** Página inicial guiada do RH: progresso, próximo passo e as etapas do ciclo NR-1. */
export interface Pendencia { texto: string; rota: string; urgente?: boolean }

export function JornadaNR1({ dados, base, bloqueio, pendencias = [] }: { dados: DadosJornada; base: string; bloqueio?: (rota: string) => string | null; pendencias?: Pendencia[] }) {
  const etapas = montarJornada(dados);
  const { pct, proxima } = progresso(etapas);
  const [abertaId, setAbertaId] = useState<string | null>(proxima?.id ?? null);
  const fases = ["Planejar", "Avaliar", "Agir", "Acompanhar"] as const;
  const COR: Record<string, string> = { Planejar: "var(--c-inicio)", Avaliar: "var(--c-diag)", Agir: "var(--c-saude)", Acompanhar: "var(--c-fora)" };

  return (
    <div className="space-y-6">
      <section className="faixa" style={{ ["--cor" as string]: proxima ? COR[proxima.fase] : "var(--c-gestao)" }}>
        <div className="grid gap-6 p-6 sm:p-8 md:grid-cols-[auto_1fr] md:items-center">
          <Anel pct={pct} />
          <div>
            <p className="faixa-eyebrow text-xs font-bold uppercase tracking-[0.14em]">Seu progresso no ciclo NR-1</p>
            {proxima ? (
              <>
                <h2 className="mt-1 text-xl sm:text-2xl">Próximo passo: <span className="degrade">{proxima.titulo}</span></h2>
                <p className="faixa-sub mt-1 text-sm">{proxima.resumo}</p>
                <Link href={base + proxima.rota} className="btn mt-4 text-sm">{proxima.acao} <ArrowRight size={16} aria-hidden /></Link>
              </>
            ) : (
              <>
                <h2 className="mt-1 text-xl">Ciclo completo</h2>
                <p className="faixa-sub mt-1 text-sm">Todas as etapas obrigatórias estão concluídas. Mantenha os pulsos de acompanhamento e programe a próxima revisão.</p>
                <Link href={base + "/selo"} className="btn mt-4 text-sm">Ver o Selo Sensus <ArrowRight size={16} aria-hidden /></Link>
              </>
            )}
          </div>
        </div>
        <div className="flex border-t" style={{ borderColor: "var(--band-line)" }}>
          {fases.map((f) => {
            const doGrupo = etapas.filter((e) => e.fase === f && e.id !== "selo");
            const feitas = doGrupo.filter((e) => e.situacao === "CONCLUIDA").length;
            return (
              <div key={f} className="flex-1 border-r px-3 py-3 text-center last:border-r-0" style={{ borderColor: "var(--band-line)" }}>
                <div className="text-xs font-bold uppercase tracking-wider" style={{ color: COR[f] }}>{f}</div>
                <div className="mt-1 font-mono text-sm">{feitas}/{doGrupo.length}</div>
              </div>
            );
          })}
        </div>
      </section>

      {pendencias.length > 0 && (
        <section className="card p-5">
          <h2 className="flex items-center gap-2 text-base"><BellRing size={18} className="text-acc-ink" /> Pendências</h2>
          <ul className="mt-3 divide-y divide-[var(--line)]">
            {pendencias.map((p, i) => (
              <li key={i}>
                <Link href={base + p.rota} className="flex items-center justify-between gap-3 py-2.5 text-sm hover:text-acc-ink">
                  <span className="flex items-center gap-2"><span className="h-2 w-2 shrink-0 rounded-full" style={{ background: p.urgente ? "var(--risco-critico)" : "var(--risco-medio)" }} />{p.texto}</span>
                  <ArrowRight size={15} className="shrink-0 text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {fases.map((f) => (
        <section key={f} style={{ ["--cor" as string]: COR[f] }}>
          <h2 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-[0.14em]" style={{ color: "var(--cor)" }}><span className="h-2 w-2 rounded-full" style={{ background: "var(--cor)" }} />{f}</h2>
          <ol className="space-y-2">
            {etapas.filter((e) => e.fase === f).map((e) => (
              <LinhaEtapa key={e.id} e={e} n={etapas.indexOf(e) + 1} base={base} aberta={abertaId === e.id} alternar={() => setAbertaId(abertaId === e.id ? null : e.id)} destaque={proxima?.id === e.id} plano={bloqueio?.(e.rota) ?? null} />
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

function LinhaEtapa({ e, n, base, aberta, alternar, destaque, plano }: { e: Etapa; n: number; base: string; aberta: boolean; alternar: () => void; destaque: boolean; plano: string | null }) {
  const { I, cor, rot } = ICONE[e.situacao];
  return (
    <li className="card overflow-hidden" style={{ borderLeft: "4px solid var(--cor)", ...(destaque ? { borderColor: "var(--cor)", boxShadow: "0 0 0 1px var(--cor), var(--shadow)" } : {}) }}>
      <button type="button" onClick={alternar} aria-expanded={aberta} className="flex w-full items-center gap-4 px-4 py-3.5 text-left">
        <I size={22} aria-label={rot} style={{ color: cor }} className="shrink-0" />
        <span className="flex-1">
          <span className="block font-semibold"><span className="mr-1.5 font-mono text-xs" style={{ color: "var(--cor)" }}>{String(n).padStart(2, "0")}</span>{e.titulo}</span>
          <span className="block text-xs text-muted">{e.detalhe}</span>
        </span>
        {plano && <span className="flex items-center gap-1 rounded-full bg-surface2 px-2 py-0.5 text-[11px] font-bold text-muted"><Lock size={11} /> Plano {plano}</span>}
        {destaque && <span className="hidden rounded-full px-2 py-0.5 text-[11px] font-bold sm:inline" style={{ background: "color-mix(in srgb, var(--cor) 18%, transparent)", color: "var(--cor)" }}>Próximo passo</span>}
        <ChevronDown size={18} aria-hidden className="shrink-0 text-muted transition-transform" style={{ transform: aberta ? "rotate(180deg)" : undefined }} />
      </button>
      {aberta && (
        <div className="grid gap-4 border-t border-line px-4 py-4 text-sm md:grid-cols-[1fr_1fr_auto] md:items-start">
          <div><b className="block text-xs uppercase tracking-wider text-muted">O que fazer</b><p className="mt-1">{e.resumo}</p></div>
          <div>
            <b className="block text-xs uppercase tracking-wider text-muted">Por que importa</b><p className="mt-1">{e.porque}</p>
            <p className="mt-2 flex gap-1.5 text-xs text-muted"><Scale size={14} aria-hidden className="mt-0.5 shrink-0" />{e.norma}</p>
          </div>
          <Link href={base + e.rota} className="inline-flex items-center gap-1.5 self-center rounded-full border border-line px-4 py-2 font-semibold hover:border-acc">{e.acao} <ArrowRight size={15} aria-hidden /></Link>
        </div>
      )}
    </li>
  );
}

function Anel({ pct }: { pct: number }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative mx-auto h-28 w-28">
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden>
        <defs><linearGradient id="anel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="var(--c-inicio)" /><stop offset=".55" stopColor="var(--sensus)" /><stop offset="1" stopColor="var(--ouro)" /></linearGradient></defs>
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--band-line)" strokeWidth="10" />
        <circle cx="50" cy="50" r={r} fill="none" stroke="url(#anel)" strokeWidth="10" strokeLinecap="round" strokeDasharray={`${(c * pct) / 100} ${c}`} />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center">
        <b className="font-mono text-2xl">{pct}%</b>
        <span className="faixa-sub text-[10px] uppercase tracking-wider">concluído</span>
      </span>
    </div>
  );
}
