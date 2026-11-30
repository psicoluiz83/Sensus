"use client";

import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { dimPorId } from "@/lib/instrumento";
import type { ResultadoDimensao } from "@/lib/risco";

/** Radar de exposição média (0 a 4) por fator: grupo selecionado contra o geral da empresa. */
export function RadarDimensoes({ grupo, geral }: { grupo: ResultadoDimensao[]; geral: ResultadoDimensao[] }) {
  const porDim = new Map(grupo.map((r) => [r.dimensaoId, r]));
  const dados = geral
    .filter((r) => r.tipo === "FATOR_RISCO")
    .map((g) => ({
      fator: dimPorId.get(g.dimensaoId)?.codigo ?? "",
      nome: dimPorId.get(g.dimensaoId)?.nome ?? "",
      geral: g.mediaScore,
      grupo: porDim.get(g.dimensaoId)?.mediaScore ?? null,
    }));

  return (
    <div className="h-80 w-full" role="img" aria-label="Gráfico de radar da exposição média por fator">
      <ResponsiveContainer>
        <RadarChart data={dados} outerRadius="72%">
          <PolarGrid stroke="var(--line)" />
          <PolarAngleAxis dataKey="fator" tick={{ fill: "var(--muted)", fontSize: 11 }} />
          <PolarRadiusAxis domain={[0, 4]} tickCount={5} tick={{ fill: "var(--muted)", fontSize: 10 }} axisLine={false} />
          <Radar name="Geral da empresa" dataKey="geral" stroke="var(--muted)" fill="var(--muted)" fillOpacity={0.12} />
          <Radar name="Grupo selecionado" dataKey="grupo" stroke="var(--sensus)" fill="var(--sensus)" fillOpacity={0.3} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Tooltip
            contentStyle={{ background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 10, color: "var(--ink)" }}
            labelFormatter={(l, p) => (p?.[0]?.payload as { nome?: string })?.nome ?? String(l)}
            formatter={(v) => (typeof v === "number" ? v.toFixed(2) : "n/d")}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
