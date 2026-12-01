"use client";

import Link from "next/link";
import { useState } from "react";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Aviso, Cartao } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { STATUS_CAMPANHA, TIPO_CAMPANHA, dataBR, useCarga } from "@/lib/dados";
import { dimPorId } from "@/lib/instrumento";
import { useEmpresa } from "../contexto";

interface Linha { escopo: "GHE" | "GERAL"; ghe_id: string | null; dimensao_id: string; n: number; media: number }
const CORES = ["var(--sensus)", "#2F6FA8", "#2E8060", "#C29234", "#7A52A8", "#B5483A"];

/** Pulso contínuo: pesquisas curtas entre as avaliações completas, com tendência por fator. */
export default function Pulsos() {
  const { sb } = useAuth();
  const { campanhas, ghes } = useEmpresa();
  const pulsos = campanhas.filter((c) => c.tipo !== "COMPLETA" && c.status !== "RASCUNHO" && c.status !== "CANCELADA");
  const { dados } = useCarga(async () => {
    const res: Record<string, Linha[]> = {};
    for (const c of pulsos) {
      const { data } = await sb.rpc("resultado_pulso", { p_campanha: c.id });
      res[c.id] = (data as Linha[]) ?? [];
    }
    return res;
  }, [sb, pulsos.map((p) => p.id).join()]);
  const [sel, setSel] = useState<string | null>(null);

  const serie = pulsos.filter((c) => c.tipo === "PULSO").slice().sort((a, b) => a.data_inicio.localeCompare(b.data_inicio));
  const dimsSerie = [...new Set(serie.flatMap((c) => c.dimensoes ?? []))];
  const pontos = serie.map((c) => {
    const p: Record<string, string | number | null> = { quando: dataBR(c.data_inicio) };
    for (const d of dimsSerie) p[d] = dados?.[c.id]?.find((l) => l.escopo === "GERAL" && l.dimensao_id === d)?.media ?? null;
    return p;
  });

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl">Pulsos e aferições</h1>
          <p className="text-sm text-muted">Pesquisas curtas entre as avaliações completas. Exposição de 0 (nenhuma) a 4 (máxima): quanto menor, melhor.</p>
        </div>
        <Link href="/app/empresa/campanhas" className="btn text-sm">Novo pulso</Link>
      </div>

      {pulsos.length === 0 && <Aviso>Nenhum pulso ainda. Crie um em Campanhas, escolhendo até 6 fatores; a sugestão é a cada três meses.</Aviso>}

      {serie.length >= 2 && dimsSerie.length > 0 && (
        <Cartao titulo="Tendência por fator (geral da empresa)">
          <div className="h-72">
            <ResponsiveContainer>
              <LineChart data={pontos}>
                <CartesianGrid stroke="var(--line)" />
                <XAxis dataKey="quando" tick={{ fill: "var(--muted)", fontSize: 12 }} />
                <YAxis domain={[0, 4]} tick={{ fill: "var(--muted)", fontSize: 12 }} />
                <Tooltip contentStyle={{ background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 10 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {dimsSerie.map((d, i) => <Line key={d} type="monotone" dataKey={d} name={dimPorId.get(d)?.nome} stroke={CORES[i % CORES.length]} strokeWidth={2} connectNulls />)}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Cartao>
      )}

      {pulsos.map((c) => {
        const linhas = dados?.[c.id] ?? [];
        const geral = linhas.filter((l) => l.escopo === "GERAL");
        const porGhe = linhas.filter((l) => l.escopo === "GHE");
        return (
          <Cartao key={c.id} titulo={c.titulo} acao={<span className="text-xs text-muted">{TIPO_CAMPANHA[c.tipo]} · {STATUS_CAMPANHA[c.status]} · {dataBR(c.data_inicio)}</span>}>
            {geral.length === 0 ? (
              <p className="text-sm text-muted">Ainda sem respostas suficientes (mínimo de 5).</p>
            ) : (
              <>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {geral.map((g) => (
                    <li key={g.dimensao_id} className="flex items-center justify-between rounded-lg bg-surface2 px-3 py-2 text-sm">
                      <span>{dimPorId.get(g.dimensao_id)?.nome}</span>
                      <span className="font-mono">{Number(g.media).toFixed(2)} <span className="text-xs text-muted">n={g.n}</span></span>
                    </li>
                  ))}
                </ul>
                {porGhe.length > 0 && (
                  <button type="button" onClick={() => setSel(sel === c.id ? null : c.id)} className="mt-3 text-sm underline">{sel === c.id ? "Ocultar" : "Ver"} por setor</button>
                )}
                {sel === c.id && (
                  <table className="mt-2 w-full text-sm">
                    <tbody>
                      {porGhe.map((l) => (
                        <tr key={`${l.ghe_id}${l.dimensao_id}`} className="border-t border-line">
                          <td className="py-1.5">{ghes.find((g) => g.id === l.ghe_id)?.nome_setor}</td><td>{dimPorId.get(l.dimensao_id)?.nome}</td>
                          <td className="text-right font-mono">{Number(l.media).toFixed(2)} <span className="text-xs text-muted">n={l.n}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </>
            )}
          </Cartao>
        );
      })}
    </main>
  );
}
