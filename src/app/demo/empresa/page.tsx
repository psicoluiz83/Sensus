"use client";

import { JornadaNR1 } from "@/components/Jornada";
import { CabecalhoPagina, Pagina } from "@/components/Shell";
import { dataBR, hoje } from "@/lib/dados";
import { useDemo } from "@/lib/demo/estado";
import { EMPRESA_DEMO, PERFIS } from "@/lib/demo/gerador";

export default function JornadaDemo() {
  const { saida, resultados, estado } = useDemo();
  const m = estado.modulos;
  const particao = resultados.filter((r) => r.grupo.escopo !== "EMPRESA" && r.tipo === "FATOR_RISCO");
  const total = PERFIS.reduce((s, p) => s + p.ghe.totalColaboradoresAtivos, 0);
  return (
    <Pagina>
      <CabecalhoPagina grupo={`${EMPRESA_DEMO.nome} (fictícia)`} titulo="Jornada NR-1"
        descricao="O caminho completo da gestão dos riscos psicossociais, do cadastro dos setores ao inventário assinado, ao plano de ação e à prova de eficácia. Clique em cada etapa para ver o que fazer e por quê." />
      <JornadaNR1 base="/demo/empresa" dados={{
        setores: PERFIS.length, setoresDescritos: PERFIS.length,
        consultaPrevia: estado.participacao.some((p) => p.tipo === "CONSULTA_PREVIA"),
        campanha: estado.assinatura ? "ASSINADA" : "ANALISE",
        adesaoPct: Math.round((100 * (saida.agrupamento.geral?.nRespondentes ?? 0)) / total),
        acoes: estado.plano.length, acoesConcluidas: estado.plano.filter((p) => p.status === "CONCLUIDO").length,
        riscosSemAcao: particao.filter((r) => (r.nivelRisco === "ALTO" || r.nivelRisco === "CRITICO") && !estado.plano.some((p) => p.dimensaoId === r.dimensaoId && p.grupo === r.grupo.rotulo)).length,
        denunciasVencidas: m.denuncias.filter((d) => (d.status === "RECEBIDA" || d.status === "EM_APURACAO") && d.prazo_resposta < hoje()).length,
        capacitacoes: m.capacitacoes.length, pulsos: 2, eficaciaAferida: estado.plano.filter((p) => p.eficacia).length,
        comunicacaoResultados: estado.participacao.some((p) => p.tipo === "COMUNICACAO_RESULTADOS"),
        revisarAte: estado.assinatura ? dataBR(new Date(Date.now() + 730 * 864e5).toISOString().slice(0, 10)) : null,
        selo: !!m.selo,
      }} />
    </Pagina>
  );
}
