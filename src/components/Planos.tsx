"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Check, Lock, Minus, Sparkles } from "lucide-react";
import { MODULOS, PLANOS, mensalidade, moduloDaRota, moduloPorId, planoMinimo, reais, type CodigoPlano, type Modulo } from "@/lib/planos";

/** Cartões dos três planos, com simulador de mensalidade pelo número de trabalhadores. */
export function TabelaPlanos({ atual, onEscolher, rotuloEscolher = "Quero este plano" }: { atual?: CodigoPlano | null; onEscolher?: (c: CodigoPlano) => void; rotuloEscolher?: string }) {
  const [n, setN] = useState(120);
  return (
    <div className="space-y-6">
      <label className="card flex flex-wrap items-center gap-4 p-4 text-sm">
        <span className="font-semibold">Quantos trabalhadores a empresa tem?</span>
        <input type="range" min={10} max={1500} step={10} value={n} onChange={(e) => setN(Number(e.target.value))} className="flex-1 accent-[var(--acc)]" />
        <span className="w-20 text-right font-mono text-lg font-bold">{n}</span>
      </label>
      <div className="grid gap-4 lg:grid-cols-3">
        {PLANOS.map((p) => {
          const fora = p.limite !== null && n > p.limite;
          const eh = atual === p.codigo;
          return (
            <div key={p.codigo} className="card relative flex flex-col p-6" style={p.destaque || eh ? { borderColor: "var(--acc)", borderWidth: 2 } : undefined}>
              {(p.destaque || eh) && (
                <span className="absolute -top-3 left-6 rounded-full px-3 py-0.5 text-xs font-bold" style={{ background: "var(--acc)", color: "var(--on-acc)" }}>
                  {eh ? "Seu plano" : "Mais escolhido"}
                </span>
              )}
              <h3 className="text-xl">{p.nome}</h3>
              <p className="mt-1 text-sm text-muted">{p.chamada}</p>
              <p className="mt-4"><span className="font-mono text-3xl font-bold">{reais(p.preco)}</span><span className="text-sm text-muted">/mês</span></p>
              <p className="text-xs text-muted">até {p.incluidos} trabalhadores; {reais(p.adicional)} por trabalhador adicional{p.limite ? `, até ${p.limite}` : ""}</p>
              <div className="mt-3 rounded-xl bg-surface2 px-3 py-2 text-sm">
                {fora ? <span className="text-muted">Acima do limite do plano para {n} trabalhadores</span> : <>Para {n} trabalhadores: <b className="font-mono">{reais(mensalidade(p, n))}</b>/mês</>}
              </div>
              <ul className="mt-4 space-y-1.5 text-sm">
                {p.recursos.map((r) => (
                  <li key={r.rotulo} className="flex justify-between gap-3 border-b border-line pb-1.5"><span className="text-muted">{r.rotulo}</span><b className="text-right">{r.valor}</b></li>
                ))}
              </ul>
              <ul className="mt-4 flex-1 space-y-1.5 text-sm">
                {MODULOS.map((m) => {
                  const tem = p.modulos.includes(m.id);
                  return (
                    <li key={m.id} className="flex gap-2" style={{ color: tem ? undefined : "var(--muted)", opacity: tem ? 1 : 0.55 }}>
                      {tem ? <Check size={16} className="mt-0.5 shrink-0" style={{ color: "var(--risco-baixo)" }} /> : <Minus size={16} className="mt-0.5 shrink-0" />}{m.nome}
                    </li>
                  );
                })}
              </ul>
              {onEscolher && !eh && <button type="button" onClick={() => onEscolher(p.codigo)} className={p.destaque ? "btn mt-5 justify-center text-sm" : "mt-5 rounded-full border border-line px-4 py-2.5 text-sm font-bold hover:border-acc"}>{rotuloEscolher}</button>}
            </div>
          );
        })}
      </div>
      <p className="text-xs text-muted">Valores mensais de referência com contrato anual, sem taxa de implantação. Todos os planos incluem a análise e a assinatura do inventário pelo psicólogo da clínica parceira, sigilo k ≥ 5, hospedagem no Brasil e atualizações. Para grupos econômicos e consultorias com várias empresas, condições sob consulta.</p>
    </div>
  );
}

/** Tela mostrada no lugar de um módulo que o plano não inclui. */
export function BloqueioPlano({ modulo, hrefPlanos, onTestar }: { modulo: Modulo; hrefPlanos: string; onTestar?: (c: CodigoPlano) => void }) {
  const m = moduloPorId.get(modulo)!;
  const p = planoMinimo(modulo);
  return (
    <main className="mx-auto max-w-2xl px-4 py-16 text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full" style={{ background: "var(--acc-soft)" }}><Lock size={24} className="text-acc-ink" /></span>
      <p className="mt-5 text-xs font-bold uppercase tracking-[0.14em] text-acc-ink">Disponível a partir do plano {p.nome}</p>
      <h1 className="mt-2 text-2xl sm:text-3xl">{m.nome}</h1>
      <p className="mt-3 text-muted">{m.descricao}</p>
      <p className="mt-2 text-sm text-muted">O plano {p.nome} custa a partir de {reais(p.preco)} por mês e também inclui: {p.modulos.filter((x) => !PLANOS[0].modulos.includes(x) && x !== modulo).map((x) => moduloPorId.get(x)!.nome).slice(0, 5).join(", ")}.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {onTestar && <button type="button" onClick={() => onTestar(p.codigo)} className="btn text-sm"><Sparkles size={16} /> Testar com o plano {p.nome}</button>}
        <Link href={hrefPlanos} className={onTestar ? "rounded-full border border-line px-5 py-3 text-sm font-bold" : "btn text-sm"}>Comparar os planos</Link>
      </div>
    </main>
  );
}

/** Bloqueia o conteúdo da área da empresa quando a rota pertence a um módulo fora do plano. */
export function GatePlano({ base, modulos, hrefPlanos, onTestar, children }: { base: string; modulos: Modulo[] | null; hrefPlanos: string; onTestar?: (c: CodigoPlano) => void; children: React.ReactNode }) {
  const caminho = usePathname();
  if (!modulos || !caminho.startsWith(base)) return <>{children}</>;
  const seg = caminho.slice(base.length + 1).split("/")[0] || undefined;
  const m = moduloDaRota(seg);
  if (m && !modulos.includes(m)) return <BloqueioPlano modulo={m} hrefPlanos={hrefPlanos} onTestar={onTestar} />;
  return <>{children}</>;
}
