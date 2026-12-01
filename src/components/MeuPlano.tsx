"use client";

import { Cartao } from "@/components/ui";
import { TabelaPlanos } from "@/components/Planos";
import { planoPorCodigo, reais, mensalidade, type CodigoPlano } from "@/lib/planos";

export interface UsoPlano { trabalhadores: number; avaliacoes_ano: number; pulsos_ano: number; gestores: number; lideres: number }

/** Situação do plano contratado, uso dos recursos e comparação. */
export function MeuPlano({ codigo, uso, onEscolher, rotuloEscolher }: { codigo: CodigoPlano | null; uso: UsoPlano; onEscolher: (c: CodigoPlano) => void; rotuloEscolher?: string }) {
  const p = codigo ? planoPorCodigo.get(codigo)! : null;
  const linhas: [string, number, number | null][] = p ? [
    ["Trabalhadores", uso.trabalhadores, p.limite],
    ["Avaliações completas no ano", uso.avaliacoes_ano, p.codigo === "BASE" ? 1 : p.codigo === "PROFISSIONAL" ? 2 : null],
    ["Pulsos no ano", uso.pulsos_ano, p.codigo === "BASE" ? 0 : p.codigo === "PROFISSIONAL" ? 4 : null],
    ["Usuários do RH e SESMT", uso.gestores, p.codigo === "BASE" ? 2 : p.codigo === "PROFISSIONAL" ? 5 : null],
    ["Painéis de liderança", uso.lideres, p.codigo === "BASE" ? 0 : p.codigo === "PROFISSIONAL" ? 15 : null],
  ] : [];
  return (
    <div className="space-y-6">
      <Cartao titulo={p ? `Plano ${p.nome}` : "Contrato personalizado"}>
        {p ? (
          <div className="grid gap-6 md:grid-cols-[16rem_1fr]">
            <div>
              <p className="font-mono text-3xl font-bold">{reais(mensalidade(p, uso.trabalhadores))}<span className="text-sm font-normal text-muted">/mês</span></p>
              <p className="mt-1 text-xs text-muted">Estimativa para {uso.trabalhadores} trabalhadores ativos cadastrados.</p>
              <p className="mt-3 text-sm">{p.chamada}</p>
            </div>
            <ul className="space-y-3 text-sm">
              {linhas.map(([r, usado, lim]) => {
                const pct = lim ? Math.min(100, (100 * usado) / lim) : lim === 0 ? 100 : 8;
                const estourou = lim !== null && usado > lim;
                return (
                  <li key={r}>
                    <div className="flex justify-between"><span>{r}</span><span className="font-mono">{usado} {lim === null ? "· ilimitado" : `de ${lim}`}</span></div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface2"><div className="h-full rounded-full" style={{ width: `${pct}%`, background: estourou ? "var(--risco-critico)" : lim === 0 ? "var(--line)" : "var(--acc)" }} /></div>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : <p className="text-sm text-muted">Sua empresa tem um contrato com todos os módulos liberados.</p>}
      </Cartao>
      <h2 className="text-lg">Comparar planos</h2>
      <TabelaPlanos atual={codigo} onEscolher={onEscolher} rotuloEscolher={rotuloEscolher} />
    </div>
  );
}
