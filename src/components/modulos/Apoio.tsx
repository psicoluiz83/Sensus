"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { QR } from "@/components/QR";
import { Aviso, Cartao } from "@/components/ui";
import { gerarParecer, type ContextoParecer } from "@/lib/assistente";
import type { ResultadoDimensao } from "@/lib/risco";

/** Assistente de redação do parecer técnico (rascunho para revisão do psicólogo). */
export function AssistenteParecer({ resultados, contexto, onUsar, desabilitado }: { resultados: ResultadoDimensao[]; contexto: ContextoParecer; onUsar: (t: string) => void; desabilitado?: boolean }) {
  const [texto, setTexto] = useState<string | null>(null);
  return (
    <div className="rounded-xl border border-dashed border-line p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-sm font-semibold"><Sparkles size={16} className="text-acc-ink" /> Assistente de redação</p>
        <button type="button" disabled={desabilitado} onClick={() => setTexto(gerarParecer(resultados, contexto))} className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold hover:border-acc disabled:opacity-40">
          {texto ? "Gerar de novo" : "Gerar rascunho do parecer"}
        </button>
      </div>
      <p className="mt-1 text-xs text-muted">Monta um rascunho com método, principais riscos, alertas, fatores de proteção, recomendações e limitações, a partir dos dados desta tela. Nada é enviado para fora do navegador. Revise e complete: a responsabilidade técnica é de quem assina.</p>
      {texto && (
        <>
          <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={12} className="mt-3 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm" />
          <button type="button" onClick={() => onUsar(texto)} className="btn mt-2 text-sm">Usar como parecer geral</button>
        </>
      )}
    </div>
  );
}

/** Canal de escuta visto pela empresa: só contagens mensais, com supressão de valores baixos. */
export function PainelEscutaEmpresa({ indicadores, link }: { indicadores: { mes: string; pedidos: number | null; atendidos: number | null }[]; link: string }) {
  const dados = [...indicadores].reverse().map((i) => ({ mes: new Date(`${i.mes.slice(0, 7)}-15T12:00`).toLocaleDateString("pt-BR", { month: "short", year: "2-digit" }), pedidos: i.pedidos ?? 0, atendidos: i.atendidos ?? 0, oculto: i.pedidos === null }));
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
      <Cartao titulo="Pedidos de apoio por mês">
        {dados.length === 0 ? <p className="text-sm text-muted">Nenhum pedido registrado ainda.</p> : (
          <>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dados}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
                  <XAxis dataKey="mes" tick={{ fill: "var(--muted)", fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fill: "var(--muted)", fontSize: 12 }} width={30} />
                  <Tooltip contentStyle={{ background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 12 }} />
                  <Bar dataKey="pedidos" name="Pedidos" fill="var(--sensus)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="atendidos" name="Atendidos" fill="var(--risco-baixo)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            {dados.some((d) => d.oculto) && <p className="mt-2 text-xs text-muted">Meses com 1 ou 2 pedidos aparecem zerados: números tão baixos poderiam identificar alguém.</p>}
          </>
        )}
        <Aviso>O RH nunca vê nome, contato ou motivo dos pedidos. Eles vão direto para a clínica parceira, que faz o acolhimento e, se necessário, encaminha para a rede de saúde.</Aviso>
      </Cartao>
      <Cartao titulo="Divulgação">
        <div className="text-center"><QR texto={link} tamanho={150} rotulo="QR Code do canal de escuta" /></div>
        <p className="mt-3 text-sm text-muted">Este QR abre o pedido de apoio sem passar pela pesquisa. Coloque nos cartazes da campanha, no refeitório e na intranet.</p>
        <code className="mt-2 block break-all rounded bg-surface2 p-2 text-xs">{link}</code>
      </Cartao>
    </div>
  );
}
