/**
 * Assistente de redação do parecer técnico. Gera um rascunho determinístico a
 * partir dos resultados agregados, para o psicólogo revisar e completar. Não usa
 * serviço externo: nenhum dado sai do navegador.
 */
import { ROTULO_NIVEL } from "@/components/ui";
import { MEDIDAS, ROTULO_HIERARQUIA, dimPorId } from "@/lib/instrumento";
import type { ResultadoDimensao } from "@/lib/risco";

export interface ContextoParecer {
  empresa: string;
  campanha: string;
  respondentes: number;
  trabalhadores: number;
  setoresAgrupados: number;
}

const nomeDim = (id: string) => dimPorId.get(id)?.nome.toLowerCase() ?? id;
const lista = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} e ${xs[xs.length - 1]}`);

export function gerarParecer(resultados: ResultadoDimensao[], c: ContextoParecer): string {
  const fatores = resultados.filter((r) => r.tipo === "FATOR_RISCO");
  const geral = fatores.filter((r) => r.grupo.escopo === "EMPRESA").sort((a, b) => b.scoreRisco - a.scoreRisco);
  const grupos = fatores.filter((r) => r.grupo.escopo !== "EMPRESA");
  const graves = grupos.filter((r) => r.nivelRisco === "ALTO" || r.nivelRisco === "CRITICO").sort((a, b) => b.scoreRisco - a.scoreRisco);
  const criticos = graves.filter((r) => r.nivelRisco === "CRITICO");
  const assedio = grupos.filter((r) => r.alertas.includes("DIMENSAO_CRITICA_COM_RELATOS"));
  const polarizados = grupos.filter((r) => r.alertas.includes("GRUPO_POLARIZADO"));
  const esgotamento = resultados.filter((r) => r.tipo === "INDICADOR_SAUDE" && r.alertas.includes("INDICADOR_SAUDE_ELEVADO") && r.grupo.escopo !== "EMPRESA");
  const protecao = geral.filter((r) => r.nivelRisco === "BAIXO").slice(-3).map((r) => nomeDim(r.dimensaoId));
  const adesao = c.trabalhadores ? Math.round((100 * c.respondentes) / c.trabalhadores) : null;

  const p: string[] = [];
  p.push(
    `A avaliação dos fatores de risco psicossociais de ${c.empresa} (${c.campanha}) foi realizada com o instrumento SENSUS-FPT-v1, de aplicação anônima, com ${c.respondentes} respondentes${adesao !== null ? ` de ${c.trabalhadores} trabalhadores (adesão de ${adesao}%)` : ""}. Os resultados foram analisados apenas de forma agregada, em grupos de no mínimo cinco respondentes${c.setoresAgrupados ? `; ${c.setoresAgrupados} setor(es) com participação insuficiente foram agrupados para preservar o anonimato` : ""}.`,
  );

  if (geral.length) {
    const top = geral.slice(0, 3).map((r) => `${nomeDim(r.dimensaoId)} (${ROTULO_NIVEL[r.nivelRisco].toLowerCase()}, ${r.probabilidade}x${r.severidade})`);
    p.push(`No conjunto da empresa, os fatores com maior nível de risco foram ${lista(top)}.`);
  }

  if (graves.length) {
    const porGrupo = new Map<string, string[]>();
    for (const r of graves.slice(0, 12)) {
      if (!porGrupo.has(r.grupo.rotulo)) porGrupo.set(r.grupo.rotulo, []);
      porGrupo.get(r.grupo.rotulo)!.push(`${nomeDim(r.dimensaoId)} (${ROTULO_NIVEL[r.nivelRisco].toLowerCase()})`);
    }
    p.push(
      `Foram identificadas ${graves.length} combinações de grupo e fator em nível alto ou crítico${criticos.length ? `, das quais ${criticos.length} críticas` : ""}. Destacam-se: ${[...porGrupo.entries()].map(([g, fs]) => `em ${g}, ${lista(fs)}`).join("; ")}.`,
    );
  } else {
    p.push("Não foram identificadas combinações de grupo e fator em nível alto ou crítico.");
  }

  if (assedio.length)
    p.push(
      `Há relatos de exposição a ${lista([...new Set(assedio.map((r) => nomeDim(r.dimensaoId)))])} em ${lista([...new Set(assedio.map((r) => r.grupo.rotulo))])}. Por se tratar de fator de severidade máxima, recomenda-se tratamento prioritário, independentemente da prevalência, com reforço do canal de denúncias, apuração dos casos e capacitação das lideranças envolvidas, nos termos da Lei 14.457/2022.`,
    );
  if (polarizados.length)
    p.push(`Os resultados de ${lista([...new Set(polarizados.map((r) => `${nomeDim(r.dimensaoId)} em ${r.grupo.rotulo}`))])} mostram alta dispersão, o que sugere vivências muito diferentes dentro do mesmo grupo. Recomenda-se escuta qualitativa (grupo focal ou entrevistas) antes de definir as medidas.`);
  if (esgotamento.length)
    p.push(`O indicador de esgotamento está elevado em ${lista([...new Set(esgotamento.map((r) => r.grupo.rotulo))])}, o que reforça a urgência das medidas sobre os fatores organizacionais desses grupos e a divulgação do canal de escuta psicológica.`);
  if (protecao.length) p.push(`Como fatores de proteção, destacam-se ${lista(protecao)}, que devem ser preservados nas mudanças planejadas.`);

  const prioridades = [...new Set(graves.map((r) => r.dimensaoId))].slice(0, 4);
  if (prioridades.length) {
    const recs = prioridades.map((id) => {
      const m = MEDIDAS.find((x) => x.dimensao_id === id);
      return m ? `${m.titulo.replace(/\.$/, "")} (medida ${ROTULO_HIERARQUIA[m.hierarquia].toLowerCase()}, para ${nomeDim(id)})` : `medidas para ${nomeDim(id)}`;
    });
    p.push(`Recomenda-se priorizar, no plano de ação, medidas sobre a organização do trabalho, em especial: ${lista(recs)}. As medidas individuais devem ser complementares às coletivas.`);
  }

  p.push(
    "Limitações: os dados resultam de autorrelato e retratam a percepção dos trabalhadores no período de referência; grupos agrupados não permitem conclusões por setor isolado. Recomenda-se aferir a eficácia das ações por pulsos de acompanhamento e revisar a avaliação em até dois anos ou após mudanças organizacionais relevantes.",
  );
  p.push("[Complementar com a análise qualitativa do profissional: observações das visitas, entrevistas, documentos e contexto da empresa.]");
  return p.join("\n\n");
}
