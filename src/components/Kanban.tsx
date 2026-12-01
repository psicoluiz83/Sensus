"use client";

import { ROTULO_NIVEL } from "@/components/ui";
import { useState } from "react";
import { MEDIDAS, ROTULO_HIERARQUIA, dimPorId } from "@/lib/instrumento";
import type { ItemPlano, StatusPlano } from "@/lib/demo/estado";
import type { ResultadoDimensao } from "@/lib/risco";

const COLUNAS: { id: StatusPlano; nome: string }[] = [
  { id: "PENDENTE", nome: "Pendente" },
  { id: "EM_ANDAMENTO", nome: "Em andamento" },
  { id: "CONCLUIDO", nome: "Concluído" },
];

const vazio: { dimensaoId: string; grupo: string; oQue: string; porQue: string; quem: string; quando: string; como: string; linhaBase?: number } = { dimensaoId: "", grupo: "", oQue: "", porQue: "", quem: "", quando: "", como: "" };

/** Plano de ação 5W2H em quadro Kanban. */
export function Kanban({ itens, onChange, riscos, onAferir }: { itens: ItemPlano[]; onChange: (i: ItemPlano[]) => void; riscos: ResultadoDimensao[]; onAferir?: (id: string) => void }) {
  const [novo, setNovo] = useState<typeof vazio | null>(null);
  const mover = (id: string, status: StatusPlano) =>
    onChange(itens.map((i) => (i.id === id ? { ...i, status, evidencia: status === "CONCLUIDO" ? i.evidencia ?? "evidencia-exemplo.pdf" : i.evidencia, concluidoEm: status === "CONCLUIDO" ? new Date().toISOString().slice(0, 10) : undefined } : i)));

  const prioridades = riscos
    .filter((r) => r.tipo === "FATOR_RISCO" && (r.nivelRisco === "ALTO" || r.nivelRisco === "CRITICO"))
    .sort((a, b) => b.scoreRisco - a.scoreRisco);

  function sugerir(r: ResultadoDimensao) {
    const m = MEDIDAS.find((x) => x.dimensao_id === r.dimensaoId);
    const d = dimPorId.get(r.dimensaoId);
    setNovo({
      dimensaoId: r.dimensaoId,
      grupo: r.grupo.rotulo,
      oQue: m?.titulo ?? "",
      porQue: `${d?.nome} em nível ${ROTULO_NIVEL[r.nivelRisco].toLowerCase()} (${r.probabilidade}x${r.severidade}) em ${r.grupo.rotulo}`,
      quem: "",
      quando: "",
      como: m ? `${m.descricao} Medida ${ROTULO_HIERARQUIA[m.hierarquia].toLowerCase()}. Aferição: ${m.indicador_eficacia}.` : "",
      linhaBase: r.mediaScore,
    });
  }

  function salvar() {
    if (!novo || !novo.oQue || !novo.quem || !novo.quando) return;
    onChange([...itens, { ...novo, id: `n${Date.now()}`, status: "PENDENTE" }]);
    setNovo(null);
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-3">
        {COLUNAS.map((c) => {
          const lista = itens.filter((i) => i.status === c.id);
          return (
            <div key={c.id} className="rounded-xl bg-surface2 p-3">
              <h3 className="mb-3 flex items-center justify-between text-sm">
                {c.nome} <span className="font-mono text-xs text-muted">{lista.length}</span>
              </h3>
              <ul className="space-y-3">
                {lista.map((i) => (
                  <li key={i.id} className="card p-3 text-sm">
                    <b className="block">{i.oQue}</b>
                    <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-2 gap-y-1 text-xs">
                      <dt className="text-muted">Por quê</dt>
                      <dd>{i.porQue}</dd>
                      <dt className="text-muted">Quem</dt>
                      <dd>{i.quem}</dd>
                      <dt className="text-muted">Quando</dt>
                      <dd className="font-mono">{new Date(i.quando + "T12:00").toLocaleDateString("pt-BR")}</dd>
                      {i.evidencia && (
                        <>
                          <dt className="text-muted">Evidência</dt>
                          <dd>📎 {i.evidencia}</dd>
                        </>
                      )}
                    </dl>
                    <details className="mt-2 text-xs">
                      <summary className="cursor-pointer text-muted">Como fazer</summary>
                      <p className="mt-1">{i.como}</p>
                    </details>
                    {i.status === "CONCLUIDO" && i.linhaBase !== undefined && onAferir && (
                      <div className="mt-2 rounded-lg border border-line p-2 text-xs">
                        {i.eficacia ? (
                          <>
                            <b style={{ color: i.eficacia === "EFICAZ" ? "var(--risco-baixo)" : i.eficacia === "PARCIAL" ? "var(--risco-medio)" : "var(--risco-critico)" }}>
                              {i.eficacia === "EFICAZ" ? "Eficaz" : i.eficacia === "PARCIAL" ? "Parcialmente eficaz" : "Ineficaz: rever a ação"}
                            </b>
                            <span className="block font-mono">Exposição: {i.linhaBase.toFixed(2)} → {i.resultado?.toFixed(2)}</span>
                          </>
                        ) : (
                          <button type="button" onClick={() => onAferir(i.id)} className="underline">Simular aferição de eficácia (pulso 90 dias depois)</button>
                        )}
                      </div>
                    )}
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {COLUNAS.filter((x) => x.id !== i.status).map((x) => (
                        <button key={x.id} type="button" onClick={() => mover(i.id, x.id)} className="rounded-full border border-line px-2.5 py-1 text-xs hover:border-acc">
                          → {x.nome}
                        </button>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      {novo ? (
        <div className="card space-y-3 p-4">
          <h3 className="text-sm">Nova ação (5W2H)</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {(
              [
                ["oQue", "O que fazer"],
                ["porQue", "Por quê"],
                ["quem", "Quem é o responsável"],
                ["quando", "Quando (prazo)"],
              ] as const
            ).map(([k, rot]) => (
              <label key={k} className="text-xs text-muted">
                {rot}
                <input
                  type={k === "quando" ? "date" : "text"}
                  value={novo[k]}
                  onChange={(e) => setNovo({ ...novo, [k]: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink"
                />
              </label>
            ))}
          </div>
          <label className="block text-xs text-muted">
            Como executar
            <textarea value={novo.como} onChange={(e) => setNovo({ ...novo, como: e.target.value })} rows={3} className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink" />
          </label>
          <div className="flex gap-2">
            <button type="button" onClick={salvar} className="btn text-sm">Adicionar ao plano</button>
            <button type="button" onClick={() => setNovo(null)} className="rounded-full border border-line px-4 py-2 text-sm">Cancelar</button>
          </div>
        </div>
      ) : (
        <div>
          <h3 className="mb-2 text-sm">Riscos altos e críticos sem ação suficiente</h3>
          <div className="flex flex-wrap gap-2">
            {prioridades.slice(0, 8).map((r) => (
              <button key={`${r.grupo.chave}${r.dimensaoId}`} type="button" onClick={() => sugerir(r)} className="rounded-full border border-line px-3 py-1.5 text-xs hover:border-acc">
                + {dimPorId.get(r.dimensaoId)?.nome} · {r.grupo.rotulo}
              </button>
            ))}
            <button type="button" onClick={() => setNovo({ ...vazio })} className="rounded-full border border-dashed border-line px-3 py-1.5 text-xs">
              + Ação em branco
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
