"use client";

import { Download, FileJson, FileSpreadsheet, FileText, Plug } from "lucide-react";
import { useState } from "react";
import { Aviso, Cartao, ROTULO_NIVEL } from "@/components/ui";
import { ROTULO_HIERARQUIA, dimPorId } from "@/lib/instrumento";
import type { ResultadoDimensao } from "@/lib/risco";

export interface LinhaPlanoExport { oQue: string; porQue: string; quem: string; quando: string; como: string; status: string; eficacia?: string | null }
export interface DadosExport {
  empresa: { nome: string; cnpj?: string };
  campanha: string;
  resultados: ResultadoDimensao[];
  notas?: Map<string, { justificativa?: string | null; parecer?: string | null }>;
  plano: LinhaPlanoExport[];
  assinatura?: { nome: string; crp: string; data: string; hash: string } | null;
}

function baixar(nome: string, conteudo: string, tipo: string) {
  const blob = new Blob([conteudo], { type: tipo });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = nome;
  a.click();
  URL.revokeObjectURL(a.href);
}
const csv = (linhas: (string | number | null | undefined)[][]) =>
  "﻿" + linhas.map((l) => l.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(";")).join("\r\n");

function linhasRisco(d: DadosExport) {
  return d.resultados
    .filter((r) => r.tipo === "FATOR_RISCO" && r.grupo.escopo !== "EMPRESA")
    .sort((a, b) => b.scoreRisco - a.scoreRisco)
    .map((r) => {
      const dim = dimPorId.get(r.dimensaoId);
      const n = d.notas?.get(`${r.grupo.chave}|${r.dimensaoId}`);
      return {
        grupo: r.grupo.rotulo, fator: dim?.nome ?? r.dimensaoId, codigo: dim?.codigo ?? "", fator_mte: dim?.fator_guia_mte ?? "complementar",
        respondentes: r.nRespondentes, media: r.mediaScore, prevalencia_alta: r.prevalenciaAlta, probabilidade: r.probabilidade, severidade: r.severidade,
        nivel: ROTULO_NIVEL[r.nivelRisco], ajustado: r.nivelRisco !== r.nivelRiscoCalculado || r.probabilidade !== r.probabilidadeCalculada,
        justificativa: n?.justificativa ?? "", parecer: n?.parecer ?? "",
      };
    });
}

/** Exportações para software de SST e para o documento-base do PGR. */
export function PainelIntegracoes({ dados }: { dados: DadosExport }) {
  const [copiado, setCopiado] = useState(false);
  const riscos = linhasRisco(dados);
  const base = `sensus-${dados.empresa.nome.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

  const textoPGR = [
    `INVENTÁRIO DE RISCOS PSICOSSOCIAIS · ${dados.empresa.nome}${dados.empresa.cnpj ? ` · CNPJ ${dados.empresa.cnpj}` : ""}`,
    `Avaliação: ${dados.campanha}. Instrumento SENSUS-FPT-v1 (13 fatores do Guia MTE de Fatores Psicossociais, 2025, e 3 fatores complementares da ISO 45003), aplicado de forma anônima, com resultados por grupo de no mínimo 5 respondentes.`,
    `Critério: risco = probabilidade (média de exposição e prevalência de exposição alta) x severidade (peso do fator), em matriz 5x5: baixo 1 a 4, médio 5 a 9, alto 10 a 14, crítico 15 a 25.`,
    "",
    ...riscos.filter((r) => r.nivel !== "Baixo").map((r) => `- ${r.grupo} | ${r.fator} (${r.fator_mte}) | P${r.probabilidade} x S${r.severidade} = ${r.nivel}${r.justificativa ? ` | ajuste técnico: ${r.justificativa}` : ""}`),
    "",
    "PLANO DE AÇÃO",
    ...dados.plano.map((p) => `- ${p.oQue} | responsável: ${p.quem} | prazo: ${p.quando} | situação: ${p.status}${p.eficacia ? ` | eficácia: ${p.eficacia}` : ""}`),
    "",
    dados.assinatura ? `Validado e assinado por ${dados.assinatura.nome}, CRP ${dados.assinatura.crp}, em ${dados.assinatura.data}. SHA-256 ${dados.assinatura.hash}.` : "Inventário ainda em análise clínica (não assinado).",
  ].join("\n");

  return (
    <div className="space-y-6">
      {!dados.assinatura && <Aviso>O inventário ainda não foi assinado. As exportações abaixo saem marcadas como preliminares e não devem ser incorporadas ao PGR antes da assinatura.</Aviso>}
      <div className="grid gap-4 md:grid-cols-3">
        <Cartao titulo="Planilha de riscos (CSV)">
          <p className="text-sm text-muted">Uma linha por grupo e fator, com probabilidade, severidade, nível e justificativa. Abre no Excel e importa nos principais softwares de SST.</p>
          <button type="button" className="btn mt-4 text-sm" onClick={() => baixar(`${base}-inventario.csv`, csv([Object.keys(riscos[0] ?? { grupo: "" }), ...riscos.map((r) => Object.values(r) as (string | number)[])]), "text/csv;charset=utf-8")}><FileSpreadsheet size={16} /> Baixar CSV</button>
        </Cartao>
        <Cartao titulo="Plano de ação (CSV)">
          <p className="text-sm text-muted">Ações no formato 5W2H, com situação e eficácia, para o cronograma do PGR.</p>
          <button type="button" className="btn mt-4 text-sm" onClick={() => baixar(`${base}-plano.csv`, csv([["o_que", "por_que", "quem", "quando", "como", "status", "eficacia"], ...dados.plano.map((p) => [p.oQue, p.porQue, p.quem, p.quando, p.como, p.status, p.eficacia ?? ""])]), "text/csv;charset=utf-8")}><FileSpreadsheet size={16} /> Baixar CSV</button>
        </Cartao>
        <Cartao titulo="Pacote completo (JSON)">
          <p className="text-sm text-muted">Inventário, critérios, plano e assinatura em formato estruturado, para integração por sistema.</p>
          <button type="button" className="btn mt-4 text-sm" onClick={() => baixar(`${base}.json`, JSON.stringify({ versao: "sensus-export-1", gerado_em: new Date().toISOString(), empresa: dados.empresa, campanha: dados.campanha, criterios: { matriz: "5x5", faixas: { baixo: [1, 4], medio: [5, 9], alto: [10, 14], critico: [15, 25] }, k_minimo: 5 }, riscos, plano: dados.plano, assinatura: dados.assinatura ?? null }, null, 2), "application/json")}><FileJson size={16} /> Baixar JSON</button>
        </Cartao>
      </div>

      <Cartao titulo="Texto para o documento-base do PGR" acao={<button type="button" className="rounded-full border border-line px-3 py-1.5 text-xs" onClick={() => { navigator.clipboard?.writeText(textoPGR); setCopiado(true); }}><FileText size={13} className="inline" /> {copiado ? "Copiado" : "Copiar"}</button>}>
        <pre className="max-h-80 overflow-auto whitespace-pre-wrap rounded-xl bg-surface2 p-4 font-mono text-xs">{textoPGR}</pre>
      </Cartao>

      <Cartao titulo="Conexões">
        <ul className="grid gap-3 text-sm sm:grid-cols-2">
          {[
            ["Software de SST e medicina do trabalho", "Importação do CSV ou do JSON no módulo de PGR. Integração direta por API sob demanda.", "Disponível por arquivo"],
            ["Folha de pagamento e afastamentos", "Importação mensal dos totais de afastamento por espécie e grupo de CID para o painel de custos.", "Em desenvolvimento"],
            ["eSocial", "Os fatores psicossociais não têm código próprio na tabela de agentes nocivos. O inventário assinado fica como documento de suporte do PGR.", "Acompanhando a norma"],
            ["API Sensus", "Acesso por chave para grupos econômicos e consultorias que gerenciam várias empresas.", "Sob consulta"],
          ].map(([t, d, s]) => (
            <li key={t} className="flex gap-3 rounded-xl border border-line p-4">
              <Plug size={18} className="mt-0.5 shrink-0 text-acc-ink" />
              <span><b className="block">{t}</b><span className="text-muted">{d}</span><span className="mt-1 block text-xs font-bold text-acc-ink">{s}</span></span>
            </li>
          ))}
        </ul>
      </Cartao>
      <p className="flex items-center gap-1.5 text-xs text-muted"><Download size={13} /> As exportações nunca incluem respostas individuais, apenas resultados agregados por grupo. Medidas: {Object.values(ROTULO_HIERARQUIA).join(", ").toLowerCase()}.</p>
    </div>
  );
}
