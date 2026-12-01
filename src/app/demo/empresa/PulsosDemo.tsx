"use client";

import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Cartao } from "@/components/ui";

/** Pulso contínuo na demonstração: série sintética de três trimestres. */
const PONTOS = [
  { quando: "fev/2026", sob: 2.7, emo: 2.9, sup: 2.0 },
  { quando: "mai/2026", sob: 2.6, emo: 2.8, sup: 1.9 },
  { quando: "ago/2026", sob: 2.3, emo: 2.7, sup: 1.6 },
];

export function PulsosDemo() {
  return (
    <Cartao titulo="Pulso contínuo (exemplo)" acao={<span className="text-xs text-muted">exposição de 0 a 4, quanto menor, melhor</span>}>
      <div className="h-60">
        <ResponsiveContainer>
          <LineChart data={PONTOS}>
            <CartesianGrid stroke="var(--line)" />
            <XAxis dataKey="quando" tick={{ fill: "var(--muted)", fontSize: 12 }} />
            <YAxis domain={[0, 4]} tick={{ fill: "var(--muted)", fontSize: 12 }} />
            <Tooltip contentStyle={{ background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 10 }} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Line type="monotone" dataKey="sob" name="Sobrecarga" stroke="var(--sensus)" strokeWidth={2} />
            <Line type="monotone" dataKey="emo" name="Exigências emocionais" stroke="#2F6FA8" strokeWidth={2} />
            <Line type="monotone" dataKey="sup" name="Falta de suporte" stroke="#2E8060" strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-2 text-xs text-muted">Pesquisas curtas a cada trimestre, com até 6 fatores, mostram se o plano de ação está mudando o dia a dia. No sistema real, o pulso é criado em Campanhas e o resultado sai direto no painel, sempre com o mínimo de 5 respostas por grupo.</p>
    </Cartao>
  );
}
