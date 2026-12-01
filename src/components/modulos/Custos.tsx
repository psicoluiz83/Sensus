"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Trash2 } from "lucide-react";
import { Aviso, Cartao, Indicador } from "@/components/ui";
import { ESPECIE, GRUPO_CID, moeda, resumirCusto, type Afastamento, type Especie, type GrupoCid, type ParamCusto } from "@/lib/modulos";

const campo = "mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink";
const MES = (m: string) => new Date(`${m}-15T12:00`).toLocaleDateString("pt-BR", { month: "short", year: "2-digit" });

/** Painel de Custo e Previdência: afastamentos agregados, custo estimado e efeito no FAP. */
export function PainelCustos({
  afastamentos,
  params,
  onSalvarParams,
  onAdicionar,
  onRemover,
}: {
  afastamentos: Afastamento[];
  params: ParamCusto;
  onSalvarParams: (p: ParamCusto) => Promise<void>;
  onAdicionar: (a: Omit<Afastamento, "id">) => Promise<void>;
  onRemover: (id: string) => Promise<void>;
}) {
  const r = resumirCusto(afastamentos, params);
  const [p, setP] = useState<ParamCusto>(params);
  const [novo, setNovo] = useState({ competencia: new Date().toISOString().slice(0, 7), especie: "ATESTADO" as Especie, grupo_cid: "F" as GrupoCid, quantidade: 1, dias: 1 });
  const [msg, setMsg] = useState<string | null>(null);
  const num = (v: string) => (v === "" ? null : Number(v.replace(",", ".")));
  const pctF = r.dias ? Math.round((100 * r.diasF) / r.dias) : 0;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Indicador rotulo="Dias perdidos" valor={r.dias} detalhe={`${r.casos} afastamentos no período`} />
        <Indicador rotulo="Por transtornos mentais" valor={`${pctF}%`} detalhe={`${r.diasF} dias, ${r.casosF} casos (CID F)`} />
        <Indicador rotulo="Custo direto estimado" valor={<span className="text-2xl">{moeda(r.custoDireto)}</span>} detalhe={r.custoF !== null ? `${moeda(r.custoF)} ligados à saúde mental` : "Informe o custo por dia"} />
        <Indicador rotulo="RAT ajustado (RAT × FAP)" valor={r.ratAjustado !== null ? `${r.ratAjustado.toFixed(2)}%` : "—"} detalhe={r.contribuicaoAnual !== null ? `≈ ${moeda(r.contribuicaoAnual)} por ano` : "Informe folha, RAT e FAP"} />
      </div>

      {r.b91F > 0 && (
        <Aviso tom="alerta">
          {r.b91F} {r.b91F === 1 ? "afastamento acidentário (B91)" : "afastamentos acidentários (B91)"} por transtorno mental no período. Benefícios acidentários entram no cálculo do FAP e aumentam a contribuição da empresa nos anos seguintes. O inventário assinado e o plano de ação são a principal defesa técnica para contestar nexos indevidos.
        </Aviso>
      )}

      <Cartao titulo="Dias de afastamento por mês e grupo">
        {r.porMes.length === 0 ? <p className="text-sm text-muted">Lance os totais do mês abaixo para ver a evolução.</p> : (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={r.porMes.map((m) => ({ ...m, mes: MES(m.mes) }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
                <XAxis dataKey="mes" tick={{ fill: "var(--muted)", fontSize: 12 }} />
                <YAxis tick={{ fill: "var(--muted)", fontSize: 12 }} width={36} />
                <Tooltip contentStyle={{ background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 12 }} />
                <Legend />
                <Bar dataKey="F" name="Mentais (F)" stackId="a" fill="var(--sensus)" />
                <Bar dataKey="M" name="Osteomusculares (M)" stackId="a" fill="var(--risco-medio)" />
                <Bar dataKey="OUTROS" name="Outros" stackId="a" fill="var(--muted)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Cartao>

      <div className="grid gap-6 lg:grid-cols-2">
        <Cartao titulo="Lançar totais do mês">
          <p className="mb-3 text-xs text-muted">Somente números agregados, por espécie e grupo de CID. Nunca nomes ou CID completo: o Sensus não guarda dado individual de saúde nesta tela.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs text-muted">Competência<input type="month" value={novo.competencia} onChange={(e) => setNovo({ ...novo, competencia: e.target.value })} className={campo} /></label>
            <label className="text-xs text-muted">Espécie<select value={novo.especie} onChange={(e) => setNovo({ ...novo, especie: e.target.value as Especie })} className={campo}>{Object.entries(ESPECIE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            <label className="text-xs text-muted">Grupo<select value={novo.grupo_cid} onChange={(e) => setNovo({ ...novo, grupo_cid: e.target.value as GrupoCid })} className={campo}>{Object.entries(GRUPO_CID).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs text-muted">Casos<input type="number" min={1} value={novo.quantidade} onChange={(e) => setNovo({ ...novo, quantidade: Number(e.target.value) })} className={campo} /></label>
              <label className="text-xs text-muted">Dias<input type="number" min={0} value={novo.dias} onChange={(e) => setNovo({ ...novo, dias: Number(e.target.value) })} className={campo} /></label>
            </div>
          </div>
          <button type="button" className="btn mt-3 text-sm" onClick={async () => { await onAdicionar({ ...novo, competencia: `${novo.competencia}-01` }); setMsg("Lançamento incluído."); }}>Incluir</button>
          {msg && <span className="ml-3 text-xs text-muted">{msg}</span>}
          {afastamentos.length > 0 && (
            <div className="mt-4 max-h-64 overflow-auto">
              <table className="w-full text-xs">
                <thead className="text-left text-muted"><tr><th className="py-1">Mês</th><th>Espécie</th><th>Grupo</th><th className="text-right">Casos</th><th className="text-right">Dias</th><th /></tr></thead>
                <tbody>
                  {[...afastamentos].sort((a, b) => b.competencia.localeCompare(a.competencia)).map((a) => (
                    <tr key={a.id} className="border-t border-line">
                      <td className="py-1.5">{MES(a.competencia.slice(0, 7))}</td><td>{a.especie}</td><td>{a.grupo_cid}</td>
                      <td className="text-right font-mono">{a.quantidade}</td><td className="text-right font-mono">{a.dias}</td>
                      <td className="text-right"><button type="button" aria-label="Remover" onClick={() => onRemover(a.id)} className="p-1 text-muted hover:text-ink"><Trash2 size={14} /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Cartao>

        <Cartao titulo="Parâmetros da empresa">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs text-muted">Folha mensal (R$)<input inputMode="decimal" value={p.folha_mensal ?? ""} onChange={(e) => setP({ ...p, folha_mensal: num(e.target.value) })} className={campo} /></label>
            <label className="text-xs text-muted">Custo por dia de afastamento (R$)<input inputMode="decimal" value={p.custo_dia_afastamento ?? ""} onChange={(e) => setP({ ...p, custo_dia_afastamento: num(e.target.value) })} className={campo} /></label>
            <label className="text-xs text-muted">Alíquota RAT (%)<select value={p.rat_aliquota ?? ""} onChange={(e) => setP({ ...p, rat_aliquota: num(e.target.value) })} className={campo}><option value="">—</option><option value="1">1%</option><option value="2">2%</option><option value="3">3%</option></select></label>
            <label className="text-xs text-muted">FAP vigente (0,5000 a 2,0000)<input inputMode="decimal" value={p.fap ?? ""} onChange={(e) => setP({ ...p, fap: num(e.target.value) })} className={campo} /></label>
          </div>
          <button type="button" className="btn mt-3 text-sm" onClick={async () => { await onSalvarParams(p); setMsg("Parâmetros salvos."); }}>Salvar parâmetros</button>
          <div className="mt-4 space-y-2 text-xs text-muted">
            <p><b className="text-ink">Como calculamos.</b> Custo direto = dias perdidos × custo por dia (salário, encargos e reposição; uma referência comum é o custo mensal do trabalhador dividido por 22). Contribuição RAT ajustada ≈ folha mensal × 13 × RAT × FAP.</p>
            {r.economiaFap01 !== null && <p>Cada redução de 0,1 no FAP representa cerca de <b className="text-ink">{moeda(r.economiaFap01)} por ano</b> para esta folha.</p>}
            <p>O FAP é calculado pela Previdência a partir dos benefícios acidentários, de sua duração e custo. Prevenir afastamentos por transtornos mentais reduz custo direto agora e contribuição nos anos seguintes.</p>
          </div>
        </Cartao>
      </div>
    </div>
  );
}
