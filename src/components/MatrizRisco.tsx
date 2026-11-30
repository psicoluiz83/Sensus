"use client";

import { useState } from "react";
import { dimPorId } from "@/lib/instrumento";
import { nivelPorScore, resolverCriterios, type ResultadoDimensao } from "@/lib/risco";
import { COR_NIVEL, SeloNivel } from "./ui";

const crit = resolverCriterios();
const ROT_P = ["Rara", "Improvável", "Possível", "Provável", "Muito provável"];
const ROT_S = ["Leve", "Menor", "Moderada", "Grave", "Muito grave"];

/** Matriz 5x5 interativa: probabilidade no eixo vertical, severidade no horizontal. */
export function MatrizRisco({ resultados }: { resultados: ResultadoDimensao[] }) {
  const [sel, setSel] = useState<[number, number] | null>(null);
  const fatores = resultados.filter((r) => r.tipo === "FATOR_RISCO");
  const celula = (p: number, s: number) => fatores.filter((r) => r.probabilidade === p && r.severidade === s);
  const selecionados = sel ? celula(sel[0], sel[1]) : [];

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="overflow-x-auto">
        <table className="w-full table-fixed border-separate" style={{ borderSpacing: 4 }}>
          <colgroup><col className="w-10 sm:w-28" /><col /><col /><col /><col /><col /></colgroup>
          <caption className="sr-only">Matriz de risco: probabilidade por severidade</caption>
          <tbody>
            {[5, 4, 3, 2, 1].map((p) => (
              <tr key={p}>
                <th scope="row" className="pr-2 text-right text-xs font-medium text-muted">
                  <span className="font-mono">{p}</span> <span className="hidden sm:inline">{ROT_P[p - 1]}</span>
                </th>
                {[1, 2, 3, 4, 5].map((s) => {
                  const itens = celula(p, s);
                  const nivel = nivelPorScore(p * s, crit);
                  const ativo = sel?.[0] === p && sel?.[1] === s;
                  return (
                    <td key={s} className="p-0">
                      <button
                        type="button"
                        onClick={() => setSel(ativo ? null : [p, s])}
                        aria-pressed={ativo}
                        aria-label={`Probabilidade ${p}, severidade ${s}: ${itens.length} fatores`}
                        className="flex aspect-square w-full min-w-10 items-center justify-center rounded-lg font-mono text-sm font-semibold transition"
                        style={{
                          background: `color-mix(in srgb, ${COR_NIVEL[nivel]} ${itens.length ? 55 : 14}%, transparent)`,
                          outline: ativo ? "3px solid var(--ink)" : "none",
                          color: itens.length ? "var(--ink)" : "transparent",
                        }}
                      >
                        {itens.length || "·"}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
            <tr>
              <td />
              {[1, 2, 3, 4, 5].map((s) => (
                <th key={s} scope="col" className="pt-1 text-center text-xs font-medium text-muted">
                  <span className="font-mono">{s}</span>
                  <span className="hidden md:block">{ROT_S[s - 1]}</span>
                </th>
              ))}
            </tr>
          </tbody>
        </table>
        <p className="mt-2 text-xs text-muted">Vertical: probabilidade. Horizontal: severidade. Toque em uma célula para ver os fatores.</p>
      </div>
      <div>
        {sel ? (
          <>
            <h3 className="text-sm">
              Probabilidade {sel[0]} × severidade {sel[1]} <span className="font-mono text-muted">= {sel[0] * sel[1]}</span>
            </h3>
            {selecionados.length === 0 ? (
              <p className="mt-2 text-sm text-muted">Nenhum fator nesta célula.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {selecionados.map((r) => (
                  <li key={`${r.grupo.chave}${r.dimensaoId}`} className="flex items-center justify-between gap-3 rounded-lg bg-surface2 px-3 py-2 text-sm">
                    <span>
                      <b>{dimPorId.get(r.dimensaoId)?.nome}</b>
                      <span className="block text-xs text-muted">{r.grupo.rotulo}</span>
                    </span>
                    <SeloNivel nivel={r.nivelRisco} />
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : (
          <div className="text-sm text-muted">
            <p>A matriz cruza a probabilidade (média do grupo e parcela de pessoas muito expostas) com a severidade de cada fator.</p>
            <ul className="mt-3 space-y-1.5">
              {(["BAIXO", "MEDIO", "ALTO", "CRITICO"] as const).map((n) => (
                <li key={n} className="flex items-center gap-2">
                  <SeloNivel nivel={n} />
                  <span className="font-mono text-xs">
                    {n === "BAIXO" ? "1 a 4" : n === "MEDIO" ? "5 a 9" : n === "ALTO" ? "10 a 14" : "15 a 25"}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
