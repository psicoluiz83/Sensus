"use client";

import { DIMENSOES, MEDIDAS, ROTULO_HIERARQUIA, dimPorId } from "@/lib/instrumento";
import { EMPRESA_DEMO } from "@/lib/demo/gerador";
import type { ItemPlano } from "@/lib/demo/estado";
import type { ResultadoDimensao } from "@/lib/risco";
import { Logo, ROTULO_ALERTA, ROTULO_NIVEL } from "./ui";

interface Props {
  resultados: ResultadoDimensao[];
  ajustados: Record<string, { justificativa: string }>;
  pareceres: Record<string, string>;
  parecerGeral: string;
  assinatura: { nome: string; crp: string; em: string; hash: string } | null;
  plano: ItemPlano[];
}

/**
 * Inventário de Riscos Psicossociais no formato de documento (imprimível / PDF pelo navegador).
 * Estrutura conforme o conteúdo mínimo do item 1.5.7.3.2 da NR-1.
 */
export function Inventario({ resultados, ajustados, pareceres, parecerGeral, assinatura, plano }: Props) {
  const grupos = [...new Map(resultados.filter((r) => r.grupo.escopo !== "EMPRESA").map((r) => [r.grupo.chave, r.grupo])).values()];
  const fatores = resultados.filter((r) => r.tipo === "FATOR_RISCO" && r.grupo.escopo !== "EMPRESA");
  const chave = (r: ResultadoDimensao) => `${r.grupo.chave}|${r.dimensaoId}`;

  return (
    <article id="inventario" className="inventario mx-auto max-w-4xl bg-white p-8 text-[13px] leading-relaxed text-neutral-900 shadow-xl print:shadow-none" style={{ fontFamily: "Arial, sans-serif" }}>
      <header className="flex items-start justify-between border-b-2 border-neutral-800 pb-3">
        <div>
          <p className="text-[11px] uppercase tracking-wider text-neutral-500">Programa de Gerenciamento de Riscos · NR-1</p>
          <h1 className="text-xl font-bold" style={{ fontFamily: "Arial" }}>Inventário de Riscos Psicossociais</h1>
          <p>{EMPRESA_DEMO.nome} ({EMPRESA_DEMO.observacao}) · CNPJ {EMPRESA_DEMO.cnpj} · CNAE {EMPRESA_DEMO.cnae} · Grau de risco {EMPRESA_DEMO.grauRisco}</p>
        </div>
        <span className="text-neutral-800"><Logo tamanho={36} /></span>
      </header>

      {!assinatura && (
        <p className="mt-3 border border-amber-500 bg-amber-50 px-3 py-2 font-bold text-amber-800">MINUTA EM ANÁLISE CLÍNICA. Sem validade até a assinatura do responsável técnico.</p>
      )}

      <h2 className="mt-5 text-sm font-bold uppercase">1. Identificação e critérios</h2>
      <p>Avaliação: {EMPRESA_DEMO.campanha}, coleta de {EMPRESA_DEMO.periodo}. Instrumento SENSUS-FPT-v1 (73 itens, 17 dimensões, 13 fatores do Guia MTE 2025), complementado por análise técnica do psicólogo.</p>
      <p className="mt-1">Critérios: probabilidade de 1 a 5 pela maior classe entre a média de exposição do grupo (cortes 0,8, 1,6, 2,4 e 3,2) e a parcela de trabalhadores em exposição alta (10%, 25%, 40% e 60%); severidade de 1 a 5 pelo potencial de dano de cada fator; nível pelo produto P × S (1 a 4 baixo, 5 a 9 médio, 10 a 14 alto, 15 a 25 crítico). Nenhum resultado com menos de 5 respondentes; setores pequenos foram agrupados.</p>

      <h2 className="mt-5 text-sm font-bold uppercase">2. Grupos de trabalhadores avaliados</h2>
      <table className="mt-1 w-full border-collapse">
        <thead><tr className="bg-neutral-100"><th className="border p-1 text-left">Grupo</th><th className="border p-1 text-left">Setores incluídos</th><th className="border p-1">Respondentes</th></tr></thead>
        <tbody>
          {grupos.map((g) => (
            <tr key={g.chave}><td className="border p-1">{g.rotulo}</td><td className="border p-1">{g.ghesIncluidos.length} setor(es)</td><td className="border p-1 text-center">{g.nRespondentes}</td></tr>
          ))}
        </tbody>
      </table>

      <h2 className="mt-5 text-sm font-bold uppercase">3. Perigos, riscos e classificação</h2>
      <table className="mt-1 w-full border-collapse text-[12px]">
        <thead><tr className="bg-neutral-100"><th className="border p-1 text-left">Grupo</th><th className="border p-1 text-left">Fator (perigo)</th><th className="border p-1 text-left">Possíveis agravos</th><th className="border p-1">P</th><th className="border p-1">S</th><th className="border p-1">Nível</th></tr></thead>
        <tbody>
          {fatores.filter((r) => r.nivelRisco !== "BAIXO").sort((a, b) => b.scoreRisco - a.scoreRisco).map((r) => {
            const d = dimPorId.get(r.dimensaoId);
            const aj = ajustados[chave(r)];
            return (
              <tr key={chave(r)}>
                <td className="border p-1">{r.grupo.rotulo}</td>
                <td className="border p-1">{d?.nome}{d?.fator_guia_mte ? ` (Guia MTE: ${d.fator_guia_mte})` : ""}{r.alertas.length > 0 && <span className="block text-[11px] text-neutral-500">{r.alertas.map((a) => ROTULO_ALERTA[a]).join(", ")}</span>}{aj && <span className="block text-[11px] italic">Ajuste clínico: {aj.justificativa}</span>}{pareceres[chave(r)] && <span className="block text-[11px]">Parecer: {pareceres[chave(r)]}</span>}</td>
                <td className="border p-1">{d?.consequencias.join("; ")}</td>
                <td className="border p-1 text-center">{r.probabilidade}</td>
                <td className="border p-1 text-center">{r.severidade}</td>
                <td className="border p-1 text-center font-bold">{ROTULO_NIVEL[r.nivelRisco]}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-1 text-[11px] text-neutral-500">Fatores classificados como baixos ({fatores.filter((r) => r.nivelRisco === "BAIXO").length} combinações de grupo e fator) seguem em monitoramento e constam do registro completo no sistema.</p>

      <h2 className="mt-5 text-sm font-bold uppercase">4. Medidas de prevenção (plano de ação)</h2>
      <table className="mt-1 w-full border-collapse text-[12px]">
        <thead><tr className="bg-neutral-100"><th className="border p-1 text-left">O quê</th><th className="border p-1 text-left">Por quê</th><th className="border p-1 text-left">Quem</th><th className="border p-1">Quando</th><th className="border p-1">Situação</th></tr></thead>
        <tbody>
          {plano.map((p) => (
            <tr key={p.id}><td className="border p-1">{p.oQue}</td><td className="border p-1">{p.porQue}</td><td className="border p-1">{p.quem}</td><td className="border p-1 text-center">{new Date(p.quando + "T12:00").toLocaleDateString("pt-BR")}</td><td className="border p-1 text-center">{p.status.replace("_", " ").toLowerCase()}</td></tr>
          ))}
        </tbody>
      </table>
      <p className="mt-1 text-[11px] text-neutral-500">Medidas de referência por fator: {MEDIDAS.length} na biblioteca do Sensus, na ordem de prioridade da NR-1 ({Object.values(ROTULO_HIERARQUIA).join(", ").toLowerCase()}). Instrumento com {DIMENSOES.length} dimensões.</p>

      <h2 className="mt-5 text-sm font-bold uppercase">5. Parecer técnico</h2>
      <p className="whitespace-pre-wrap">{parecerGeral || "(a ser preenchido pelo psicólogo responsável)"}</p>

      <footer className="mt-8 border-t border-neutral-300 pt-3">
        {assinatura ? (
          <>
            <p><b>Validado e assinado eletronicamente</b> por {assinatura.nome}, psicólogo(a), CRP {assinatura.crp}, em {assinatura.em}.</p>
            <p className="break-all font-mono text-[10px] text-neutral-500">SHA-256 do conteúdo: {assinatura.hash}</p>
            <p className="text-[11px] text-neutral-500">Revisão até: {new Date(Date.now() + 730 * 864e5).toLocaleDateString("pt-BR")} · Guarda mínima: 20 anos. Documento de demonstração, sem validade.</p>
          </>
        ) : (
          <p className="text-neutral-500">Assinatura pendente.</p>
        )}
      </footer>
    </article>
  );
}
