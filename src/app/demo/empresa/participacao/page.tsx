"use client";

import { useState } from "react";
import { CabecalhoPagina, Pagina } from "@/components/Shell";
import { Cartao } from "@/components/ui";
import { dataBR, hoje } from "@/lib/dados";
import { useDemo } from "@/lib/demo/estado";

const TIPOS: Record<string, string> = { CONSULTA_PREVIA: "Consulta prévia", COMUNICACAO_RESULTADOS: "Comunicação dos resultados", REUNIAO_CIPA: "Reunião da CIPA", GRUPO_FOCAL: "Grupo focal", ENTREVISTA_COLETIVA: "Entrevista coletiva", TREINAMENTO: "Treinamento", OUTRO: "Outro" };

export default function ParticipacaoDemo() {
  const { estado, registrarParticipacao } = useDemo();
  const [f, setF] = useState({ tipo: "COMUNICACAO_RESULTADOS", data: hoje(), descricao: "", participantes: 20 });
  const campo = "mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm";
  return (
    <Pagina largura="max-w-5xl">
      <CabecalhoPagina grupo="Gestão do risco" titulo="Participação dos trabalhadores" descricao="Registros de consulta, comunicação e envolvimento dos trabalhadores e da CIPA ao longo do ciclo, com evidências." />
      <Cartao titulo="Novo registro">
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="text-xs text-muted">Tipo<select value={f.tipo} onChange={(e) => setF({ ...f, tipo: e.target.value })} className={campo}>{Object.entries(TIPOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label className="text-xs text-muted">Data<input type="date" value={f.data} onChange={(e) => setF({ ...f, data: e.target.value })} className={campo} /></label>
          <label className="text-xs text-muted">Participantes<input type="number" min={0} value={f.participantes} onChange={(e) => setF({ ...f, participantes: Number(e.target.value) })} className={campo} /></label>
        </div>
        <label className="mt-3 block text-xs text-muted">Descrição<textarea rows={2} value={f.descricao} onChange={(e) => setF({ ...f, descricao: e.target.value })} className={campo} placeholder="ex.: apresentação dos resultados e do plano em reunião geral, com espaço para perguntas" /></label>
        <button type="button" disabled={f.descricao.trim().length < 5} className="btn mt-3 text-sm" onClick={() => { registrarParticipacao(f); setF({ ...f, descricao: "" }); }}>Registrar</button>
      </Cartao>
      <Cartao titulo="Histórico">
        <ul className="divide-y divide-[var(--line)]">
          {estado.participacao.map((p) => (
            <li key={p.id} className="py-3 text-sm"><b>{TIPOS[p.tipo] ?? p.tipo}</b> <span className="text-muted">· {dataBR(p.data)} · {p.participantes} participantes</span><p className="text-muted">{p.descricao}</p></li>
          ))}
        </ul>
      </Cartao>
    </Pagina>
  );
}
